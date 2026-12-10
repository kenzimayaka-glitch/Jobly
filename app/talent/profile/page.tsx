"use client";
import {Suspense} from "react";
import TalentShowcaseStudio from "@/components/TalentShowcaseStudio";
import ProfilePhotoPrivacy from "@/components/ProfilePhotoPrivacy";
import PageHeader from "@/components/PageHeader";
import BottomNav from "@/components/BottomNav";
import {useAndroidAlphaNavigation} from "@/components/useAndroidAlphaNavigation";
import {useRouter} from "next/navigation";
export default function TalentProfilePage(){const alpha=useAndroidAlphaNavigation();const router=useRouter();return <Suspense fallback={null}>{alpha&&<PageHeader role="talent" label="Profil professionnel" onBack={()=>router.push("/career-os")}/>}<ProfilePhotoPrivacy/><TalentShowcaseStudio/>{alpha&&<BottomNav active="/career-os"/>}</Suspense>}
