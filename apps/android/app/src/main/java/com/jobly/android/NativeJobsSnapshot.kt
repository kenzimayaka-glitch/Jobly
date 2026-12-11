package com.jobly.android
import org.json.JSONObject
import org.json.JSONArray

/** Presentation only: strict schema, bounded strings/list, no credential or external URL. */
internal object NativeJobsSnapshot{
    private fun text(o:JSONObject,k:String,max:Int):String?{
        val v=o.opt(k);if(v==null||v==JSONObject.NULL)return null
        require(v is String&&v.length<=max&&v.none{it.isISOControl()});return v
    }
    private fun int(o:JSONObject,k:String,max:Int):Int?{
        val v=o.opt(k);if(v==null||v==JSONObject.NULL)return null
        require(v is Number&&v.toDouble().isFinite()&&v.toDouble() in 0.0..max.toDouble()&&v.toDouble()==v.toInt().toDouble());return v.toInt()
    }
    private fun bool(o:JSONObject,k:String):Boolean?{
        val v=o.opt(k);if(v==null||v==JSONObject.NULL)return null
        require(v is Boolean);return v
    }
    fun parse(o:JSONObject):NativeJobsData?=runCatching{
        require(o.keys().asSequence().all{it in setOf("offers","total","loading","error","hasMore","truncated","favoritesReady","basketCount")})
        val array=o.opt("offers")
        require(array is JSONArray&&array.length()<=400)
        val rows=(0 until array.length()).map{i->
            val j=array.getJSONObject(i)
            require(j.keys().asSequence().all{it in setOf("id","source","title","company","location","contract","remote","match","expired","saved","inBasket","canBasket","applicationStatus")})
            NativeJobsOffer(requireNotNull(text(j,"id",160)),requireNotNull(text(j,"source",20)),requireNotNull(text(j,"title",240)).also{require(it.isNotBlank())},
                text(j,"company",180),text(j,"location",180),text(j,"contract",80),text(j,"remote",80),int(j,"match",100),bool(j,"expired"),bool(j,"saved"),bool(j,"inBasket"),bool(j,"canBasket")?:false,text(j,"applicationStatus",20)?.also{require(it in setOf("prepared","submitted"))})
                .also{require(NativeJobsContract.route(it)!=null)}
        }
        require(rows.distinctBy{it.source+":"+it.id}.size==rows.size)
        NativeJobsData(rows,int(o,"total",Int.MAX_VALUE),requireNotNull(bool(o,"loading")),requireNotNull(bool(o,"error")),requireNotNull(bool(o,"hasMore")),requireNotNull(bool(o,"truncated")),requireNotNull(bool(o,"favoritesReady")),int(o,"basketCount",Int.MAX_VALUE))
    }.getOrNull()
}

/** B4.4: bounded presentation only, reuses catalogue offer validation. */
internal object NativeJobDetailSnapshot {
    fun parse(o:JSONObject):NativeJobDetailData?=runCatching{
        require(o.keys().asSequence().all{it in setOf("offer","companyDescription","facts","sections","criteria","confidence","deadline","truncated","canApply","saved","canShare")})
        val row=o.getJSONObject("offer")
        val wrapped=JSONObject().put("offers",JSONArray().put(row)).put("loading",false).put("error",false).put("hasMore",false).put("truncated",false).put("favoritesReady",false)
        val offer=requireNotNull(NativeJobsSnapshot.parse(wrapped)?.offers?.singleOrNull())
        fun str(v:Any?,max:Int):String?{if(v==null||v==JSONObject.NULL)return null;require(v is String&&v.length<=max&&v.none{it.isISOControl()});return v}
        fun strings(a:JSONArray,max:Int,chars:Int):List<String>{require(a.length()<=max);return (0 until a.length()).map{requireNotNull(str(a.get(it),chars))}}
        fun percent(v:Any?):Int?{if(v==null||v==JSONObject.NULL)return null;require(v is Number&&v.toDouble().isFinite()&&v.toDouble() in 0.0..100.0&&v.toDouble()==v.toInt().toDouble());return v.toInt()}
        val sections=o.getJSONArray("sections");require(sections.length()<=18)
        val ss=(0 until sections.length()).map{i->val s=sections.getJSONObject(i);require(s.keys().asSequence().all{it in setOf("key","title","kind","items")});NativeJobDetailSection(requireNotNull(str(s.get("key"),80)),requireNotNull(str(s.get("title"),180)),requireNotNull(str(s.get("kind"),20)),strings(s.getJSONArray("items"),12,1600))}
        require(ss.distinctBy{it.key}.size==ss.size)
        val criteria=o.getJSONArray("criteria");require(criteria.length()<=40)
        val cs=(0 until criteria.length()).map{i->val s=criteria.getJSONObject(i);require(s.keys().asSequence().all{it in setOf("id","title","status","score","required")});NativeJobCriterion(requireNotNull(str(s.get("id"),100)),requireNotNull(str(s.get("title"),180)),requireNotNull(str(s.get("status"),20)),percent(s.opt("score")),s.getBoolean("required"))}
        NativeJobDetailData(offer,str(o.opt("companyDescription"),1600),strings(o.getJSONArray("facts"),8,240),ss,cs,percent(o.opt("confidence")),str(o.opt("deadline"),120),o.getBoolean("truncated"),if(o.has("canApply"))o.get("canApply") as Boolean else false,if(o.isNull("saved"))null else o.get("saved") as Boolean,if(o.has("canShare"))o.get("canShare") as Boolean else false).also{require(NativeJobDetailContract.valid(it));require(!it.canApply||it.offer.expired!=true)}
    }.getOrNull()
}
