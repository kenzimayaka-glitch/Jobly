"use client";
import {getSupabaseClient} from "@/lib/supabase";
import {clearMobilitySession} from "./mobility-client-session";
export async function signOutJoblyAccount(){
 const result=await getSupabaseClient().auth.signOut();
 if(!result.error){clearMobilitySession();try{window.localStorage.removeItem("jobly:gmail-connection");window.localStorage.removeItem("jobly-mobility-request");}catch{}}
 return result;
}
