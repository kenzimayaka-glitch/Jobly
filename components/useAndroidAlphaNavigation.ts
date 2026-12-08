"use client";
import {useEffect,useState} from "react";
import {isJoblyAndroidShellAvailable} from "@/lib/jia/android-bridge";
// Detection is presentation-only. It never grants access or replaces server authorization.
export function useAndroidAlphaNavigation(){const [android,setAndroid]=useState(false);useEffect(()=>{setAndroid(isJoblyAndroidShellAvailable());},[]);return android;}
