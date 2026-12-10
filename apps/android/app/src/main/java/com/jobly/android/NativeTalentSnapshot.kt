package com.jobly.android

import org.json.JSONObject
import org.json.JSONArray

/** Strict, bounded presentation payload. Null is distinct from zero, no credentials or photo URLs. */
internal object NativeTalentSnapshot {
    private fun text(obj:JSONObject,key:String,max:Int):String? {
        val value=obj.opt(key)
        if(value==null || value==JSONObject.NULL)return null
        require(value is String && value.length<=max && value.none{it.isISOControl()})
        return value
    }
    private fun count(obj:JSONObject,key:String,max:Int):Int? {
        val value=obj.opt(key)
        if(value==null || value==JSONObject.NULL)return null
        require(value is Number && value.toDouble().isFinite() && value.toDouble() in 0.0..max.toDouble() &&
            value.toDouble()==value.toInt().toDouble())
        return value.toInt()
    }
    fun parse(obj:JSONObject):NativeTalentHomeData?=runCatching{
        require(obj.keys().asSequence().all{it in setOf("firstName","offers","applications","completion","recommendations","welcomeBonus")})
        val list=obj.opt("recommendations")
        val offers=if(list==null || list==JSONObject.NULL)null else {
            require(list is JSONArray && list.length()<=3)
            (0 until list.length()).map{index->
                val item=list.getJSONObject(index)
                require(item.keys().asSequence().all{it in setOf("id","source","title","company","location","match")})
                NativeTalentOffer(requireNotNull(text(item,"id",160)),requireNotNull(text(item,"source",20)),
                    requireNotNull(text(item,"title",240)).also{require(it.isNotBlank())},
                    text(item,"company",180),text(item,"location",180),count(item,"match",100))
                    .also{require(NativeTalentHomeContract.offerRoute(it)!=null)}
            }
        }
        NativeTalentHomeData(firstName=text(obj,"firstName",80).orEmpty(),offers=count(obj,"offers",Int.MAX_VALUE),
            applications=count(obj,"applications",Int.MAX_VALUE),completion=count(obj,"completion",100),
            recommendations=offers,welcomeBonus=text(obj,"welcomeBonus",500))
    }.getOrNull()
}
