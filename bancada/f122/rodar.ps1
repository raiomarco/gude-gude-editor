$ErrorActionPreference = "Stop"
$p = [Diagnostics.Process]::GetCurrentProcess()
$p.PriorityClass = "BelowNormal"
$p.ProcessorAffinity = 0xffffff
# Limites herdados inclusive pelos subprocessos do Edge (Windows x64).
Add-Type @"
using System;
using System.Runtime.InteropServices;
public class Limites {
 [DllImport("kernel32.dll")] static extern IntPtr CreateJobObject(IntPtr a, string n);
 [DllImport("kernel32.dll")] static extern bool SetInformationJobObject(IntPtr j,int t,byte[] b,int n);
 [DllImport("kernel32.dll")] static extern bool AssignProcessToJobObject(IntPtr j,IntPtr p);
 public static void Aplicar(IntPtr p){
   var j=CreateJobObject(IntPtr.Zero,null);
   var b=new byte[64]; // JOBOBJECT_BASIC_LIMIT_INFORMATION
   BitConverter.GetBytes(0x30).CopyTo(b,16);
   BitConverter.GetBytes(0xffffffL).CopyTo(b,48);
   BitConverter.GetBytes(0x4000).CopyTo(b,56);
   if(!SetInformationJobObject(j,2,b,b.Length)||!AssignProcessToJobObject(j,p))
     throw new Exception("Falha ao limitar o job");
 }
}
"@
[Limites]::Aplicar($p.Handle)
Set-Location $PSScriptRoot
node --expose-gc medir.mjs @args
exit $LASTEXITCODE
