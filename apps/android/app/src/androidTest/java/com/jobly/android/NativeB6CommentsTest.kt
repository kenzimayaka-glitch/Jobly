package com.jobly.android
import androidx.test.ext.junit.runners.AndroidJUnit4
import org.junit.Assert.*
import org.junit.Test
import org.junit.runner.RunWith
@RunWith(AndroidJUnit4::class)
class NativeB6CommentsTest{
 @Test fun commentMutationRequiresCurrentMemberAndUnlockedSnapshot(){
 val row=NativeB6Row("post1","POST","QA","Fixture",null,0,0)
 val data=NativeB6Catalog("/communities/group1",listOf(row),false,true,false,membership="MEMBER")
 val value="""{"id":"post1","kind":"comment","content":"Bonjour"}"""
 assertTrue(NativeB6CatalogContract.permits(data,"social",value))
 assertFalse(NativeB6CatalogContract.permits(data.copy(providerWriteLocked=true),"social",value))
 assertFalse(NativeB6SocialContract.permits(data.copy(providerWriteLocked=true),value))
 assertFalse(NativeB6CatalogContract.permits(data.copy(membership="BANNED"),"social",value))
 assertFalse(NativeB6CatalogContract.permits(data.copy(rows=emptyList()),"social",value))
 assertFalse(NativeB6CatalogContract.permits(data,"social",value.replace("Bonjour"," ")))
 }
 @Test fun scopeBound(){
 val row=NativeB6Row("post1","POST","QA","Fixture",null,0,0)
 val d=NativeB6Catalog("/communities/group1",listOf(row),false,true,false,membership="MEMBER")
 assertTrue(NativeB6CatalogContract.permits(d,"commentsOpen","post1"))
 assertFalse(NativeB6CatalogContract.permits(d,"commentsOpen","other"))
 assertFalse(NativeB6CatalogContract.permits(d.copy(membership="BANNED"),"commentsOpen","post1"))
 assertFalse(NativeB6CatalogContract.permits(d.copy(route="/events"),"commentsOpen","post1"))
 assertTrue(NativeB6CatalogContract.permits(d.copy(commentThread=NativeB6CommentThread("post1",emptyList(),false)),"commentsBack",""))
 }
}
