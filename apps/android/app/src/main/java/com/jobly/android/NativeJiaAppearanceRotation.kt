package com.jobly.android

internal object NativeJiaAppearanceRotation {
    const val INTERVAL_MS = 5L * 60L * 60L * 1000L
    private val appearances=listOf("blue","white","yellow")
    private fun mix(value:Long):Long {
        var x=value.toInt()
        x=(x xor (x ushr 16))*0x45d9f3b
        x=(x xor (x ushr 16))*0x45d9f3b
        return (x xor (x ushr 16)).toLong() and 0xffffffffL
    }
    fun at(ms:Long):String {
        val slot=ms.coerceAtLeast(0L)/INTERVAL_MS
        val group=slot/3
        val position=(slot%3).toInt()
        val first=(mix(group+173)%3).toInt()
        val next=(mix(group+174)%3).toInt()
        val choices=(0..2).filter { it!=first && it!=next }
        val last=choices[(mix(group+991)%choices.size).toInt()]
        return appearances[listOf(first,3-first-last,last)[position]]
    }
    fun untilNext(ms:Long):Long = INTERVAL_MS-((ms%INTERVAL_MS+INTERVAL_MS)%INTERVAL_MS)
}
