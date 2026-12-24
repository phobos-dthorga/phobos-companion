# Empties Windows' cache of files read (the standby list), as a large build does; for GitHub's throwaway machine only.
Add-Type @"
using System; using System.Runtime.InteropServices;
public static class P {
  [DllImport("ntdll.dll")] public static extern int NtSetSystemInformation(int c, ref int i, int l);
  [DllImport("advapi32.dll", SetLastError=true)] static extern bool OpenProcessToken(IntPtr p, uint a, out IntPtr t);
  [DllImport("advapi32.dll", SetLastError=true, CharSet=CharSet.Unicode)] static extern bool LookupPrivilegeValue(string s, string n, out long l);
  [StructLayout(LayoutKind.Sequential, Pack=1)] struct TP { public int C; public long L; public int A; }
  [DllImport("advapi32.dll", SetLastError=true)] static extern bool AdjustTokenPrivileges(IntPtr t, bool d, ref TP n, int l, IntPtr a, IntPtr b);
  public static int Go() { IntPtr t; OpenProcessToken(System.Diagnostics.Process.GetCurrentProcess().Handle, 0x28, out t);
    TP p = new TP(); p.C=1; p.A=2; LookupPrivilegeValue(null, "SeProfileSingleProcessPrivilege", out p.L); AdjustTokenPrivileges(t,false,ref p,0,IntPtr.Zero,IntPtr.Zero);
    int c=2; NtSetSystemInformation(80, ref c, 4); c=4; return NtSetSystemInformation(80, ref c, 4); }
}
"@
"status " + [P]::Go()
