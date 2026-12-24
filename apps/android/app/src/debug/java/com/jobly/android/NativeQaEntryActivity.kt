package com.jobly.android

class NativeQaEntryActivity:android.app.Activity(){
    override fun onCreate(savedInstanceState:android.os.Bundle?){
        super.onCreate(savedInstanceState)
        startActivity(android.content.Intent(this,JoblyDeskActivity::class.java))
        finish()
    }
}
