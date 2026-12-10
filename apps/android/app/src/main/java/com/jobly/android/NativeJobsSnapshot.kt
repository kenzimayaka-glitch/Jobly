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
