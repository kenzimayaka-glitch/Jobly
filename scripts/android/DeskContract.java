package com.jobly.android;

import java.nio.file.Files;
import java.nio.file.Path;
import java.util.*;
import java.util.stream.Collectors;

// Run against the compiled nativeRc classes with the QA register as argument.
public final class DeskContract {
 public static void main(String[] args) throws Exception {
  var roles=List.of("talent","recruiter","partner","admin");
  var actual=new HashMap<String,Set<String>>();
  for(var role:roles){
   for(var desk:Desk.Companion.allowed(role)){
    if(desk.getFr().isBlank()||desk.getEn().isBlank())throw new AssertionError(desk);
    if(!actual.computeIfAbsent(desk.getRoute(),k->new HashSet<>()).add(role))throw new AssertionError(desk);
   }
  }
  if(!Desk.Companion.allowed("unknown").isEmpty())throw new AssertionError("Unknown role");
  var seen=new HashSet<String>();
  int menu=0;
  for(String line:Files.readAllLines(Path.of(args[0]))){
   if(!line.startsWith("| J-"))continue;
   String route=line.split("`")[1];
   if(!seen.add(route))throw new AssertionError(route);
   String entry=line.split("\\|")[4].trim();
   Set<String> expected=Arrays.stream(entry.substring(entry.lastIndexOf(" · ")+3).split(", ")).filter(roles::contains).collect(Collectors.toSet());
   if(!expected.equals(actual.getOrDefault(route,Set.of())))throw new AssertionError(route+" expected "+expected+" got "+actual.get(route));
   if(!expected.isEmpty())menu++;
  }
  if(seen.size()!=117||menu!=86||actual.size()!=86)throw new AssertionError("Catalog drift");
  System.out.println("117 route checks, 86 role menus, 31 outside menus, unknown role denied");
 }
}
