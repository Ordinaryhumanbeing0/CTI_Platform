// CTI Platform - Mock Threat Intelligence Database
const mockData = {
  stats: {
    totalCVEs: 1420,
    criticalCVEs: 112,
    highCVEs: 485,
    mediumCVEs: 618,
    lowCVEs: 205,
    kevCount: 45,
    avgEPSS: 0.184, // 18.4%
    latestNewsCount: 8
  },
  
  cves: [
    {
      id: "CVE-2024-3094",
      cvss: 10.0,
      severity: "Critical",
      published: "2024-03-29",
      modified: "2024-04-02",
      vendor: "XZ Utils",
      product: "XZ Utils",
      epss: 0.9412,
      kev: true,
      attackVector: "Network",
      complexity: "Low",
      privilegesRequired: "None",
      userInteraction: "None",
      cwe: "CWE-506 (Embedded Malicious Code)",
      description: "Malicious code was discovered in the upstream tarballs of xz, starting with version 5.6.0. Through a series of complex obfuscations, the liblzma build process extracts a prebuilt object file from a disguised test file existing in the source code, which is then used to modify specific functions in the liblzma code. This results in a modified liblzma library that can be used by any software linked against this library, most notably sshd, allowing unauthorized remote code execution under specific conditions.",
      affectedVersions: "5.6.0 to 5.6.1",
      references: [
        "https://nvd.nist.gov/vuln/detail/CVE-2024-3094",
        "https://www.cisa.gov/news-events/alerts/2024/03/29/reported-vulnerability-xz-utils-affecting-debian-unstable",
        "https://www.openwall.com/lists/oss-security/2024/03/29/4"
      ]
    },
    {
      id: "CVE-2024-21626",
      cvss: 8.6,
      severity: "High",
      published: "2024-01-31",
      modified: "2024-02-15",
      vendor: "Docker",
      product: "runc",
      epss: 0.7845,
      kev: true,
      attackVector: "Local",
      complexity: "Low",
      privilegesRequired: "High",
      userInteraction: "Required",
      cwe: "CWE-22 (Improper Limitation of a Pathname to a Restricted Directory)",
      description: "In runc 1.1.11 and earlier, as well as containerd 1.6.27 and earlier, a file descriptor leak vulnerability allows an attacker to break out of a container. By deploying a malicious container image or executing a malicious process within a container, a local attacker can gain access to the host filesystem and execute arbitrary code with root privileges on the host.",
      affectedVersions: "<= 1.1.11",
      references: [
        "https://nvd.nist.gov/vuln/detail/CVE-2024-21626",
        "https://github.com/opencontainers/runc/security/advisories/GHSA-xr7r-f8xq-vfvv",
        "https://www.suse.com/support/kb/doc/?id=000021315"
      ]
    },
    {
      id: "CVE-2023-38831",
      cvss: 7.8,
      severity: "High",
      published: "2023-08-23",
      modified: "2023-11-20",
      vendor: "RARLAB",
      product: "WinRAR",
      epss: 0.9688,
      kev: true,
      attackVector: "Local",
      complexity: "Low",
      privilegesRequired: "None",
      userInteraction: "Required",
      cwe: "CWE-94 (Improper Control of Generation of Code)",
      description: "WinRAR before 6.23 allows a remote attacker to execute arbitrary code on a target system. This occurs because WinRAR fails to properly process temporary files when opening crafted ZIP archives. Exploitation requires user interaction: opening a specially crafted archive file and clicking on an apparently harmless file inside, which triggers the execution of a hidden payload.",
      affectedVersions: "< 6.23",
      references: [
        "https://nvd.nist.gov/vuln/detail/CVE-2023-38831",
        "https://www.group-ib.com/blog/cve-2023-38831-winrar-zero-day/",
        "https://www.cisa.gov/known-exploited-vulnerabilities-catalog"
      ]
    },
    {
      id: "CVE-2023-4966",
      cvss: 9.4,
      severity: "Critical",
      published: "2023-10-10",
      modified: "2023-11-08",
      vendor: "Citrix",
      product: "NetScaler ADC / Gateway",
      epss: 0.9734,
      kev: true,
      attackVector: "Network",
      complexity: "Low",
      privilegesRequired: "None",
      userInteraction: "None",
      cwe: "CWE-119 (Improper Restriction of Operations within the Bounds of a Memory Buffer)",
      description: "A sensitive information disclosure vulnerability, known as 'Citrix Bleed', has been identified in NetScaler ADC and NetScaler Gateway. When configured as a Gateway or an AAA virtual server, this vulnerability allows an unauthenticated attacker to remotely hijack existing authenticated sessions, bypassing multi-factor authentication (MFA) and gaining full access to the target network.",
      affectedVersions: "NetScaler ADC and Gateway 13.0, 13.1, 14.1",
      references: [
        "https://nvd.nist.gov/vuln/detail/CVE-2023-4966",
        "https://support.citrix.com/article/CTX579459/netscaler-adc-and-netscaler-gateway-security-bulletin-for-cve20234966-and-cve20234967",
        "https://www.cisa.gov/news-events/cybersecurity-advisories/aa23-325a"
      ]
    },
    {
      id: "CVE-2024-1709",
      cvss: 10.0,
      severity: "Critical",
      published: "2024-02-21",
      modified: "2024-02-27",
      vendor: "ConnectWise",
      product: "ScreenConnect",
      epss: 0.9572,
      kev: true,
      attackVector: "Network",
      complexity: "Low",
      privilegesRequired: "None",
      userInteraction: "None",
      cwe: "CWE-288 (Authentication Bypass Using an Alternate Path)",
      description: "ConnectWise ScreenConnect 23.9.7 and prior is vulnerable to an authentication bypass. This allows an unauthenticated attacker to access the setup wizard of an already configured ScreenConnect instance and create a new administrative user account, leading to complete control of the ScreenConnect server and all managed endpoints.",
      affectedVersions: "<= 23.9.7",
      references: [
        "https://nvd.nist.gov/vuln/detail/CVE-2024-1709",
        "https://www.connectwise.com/company/trust/security-bulletins/connectwise-screenconnect-23.9.8",
        "https://www.huntress.com/blog/slash-and-grab-screenconnect-authentication-bypass-cve-2024-1709-cve-2024-1708"
      ]
    },
    {
      id: "CVE-2024-27198",
      cvss: 9.8,
      severity: "Critical",
      published: "2024-03-04",
      modified: "2024-03-08",
      vendor: "JetBrains",
      product: "TeamCity",
      epss: 0.8924,
      kev: true,
      attackVector: "Network",
      complexity: "Low",
      privilegesRequired: "None",
      userInteraction: "None",
      cwe: "CWE-288 (Authentication Bypass Using an Alternate Path)",
      description: "In JetBrains TeamCity before 2023.11.4, an authentication bypass vulnerability allows an unauthenticated remote attacker with network access to the TeamCity server to bypass authentication checks and perform administrative actions, including executing arbitrary code or creating new administrator accounts.",
      affectedVersions: "< 2023.11.4",
      references: [
        "https://nvd.nist.gov/vuln/detail/CVE-2024-27198",
        "https://blog.jetbrains.com/teamcity/2024/03/additional-critical-security-issues-affecting-teamcity-on-premises-cve-2024-27198-and-cve-2024-27199/",
        "https://www.rapid7.com/blog/post/2024/03/04/etr-jetbrains-teamcity-authentication-bypass-cve-2024-27198-exploited-in-the-wild/"
      ]
    },
    {
      id: "CVE-2024-3400",
      cvss: 10.0,
      severity: "Critical",
      published: "2024-04-12",
      modified: "2024-04-16",
      vendor: "Palo Alto Networks",
      product: "PAN-OS",
      epss: 0.9612,
      kev: true,
      attackVector: "Network",
      complexity: "Low",
      privilegesRequired: "None",
      userInteraction: "None",
      cwe: "CWE-78 (Improper Neutralization of Special Elements used in an OS Command)",
      description: "An OS command injection vulnerability in the GlobalProtect gateway feature of Palo Alto Networks PAN-OS software allows an unauthenticated attacker to execute arbitrary code with root privileges on the firewall. This issue is restricted to PAN-OS 10.2, PAN-OS 11.0, and PAN-OS 11.1 firewalls with the configurations for both GlobalProtect gateway and device telemetry enabled.",
      affectedVersions: "10.2.0 to 10.2.9, 11.0.0 to 11.0.4, 11.1.0 to 11.1.2",
      references: [
        "https://nvd.nist.gov/vuln/detail/CVE-2024-3400",
        "https://security.paloaltonetworks.com/CVE-2024-3400",
        "https://www.volexity.com/blog/2024/04/12/zero-day-exploitation-of-unauthenticated-remote-code-execution-vulnerability-in-palo-alto-networks-pan-os-cve-2024-3400/"
      ]
    },
    {
      id: "CVE-2024-4577",
      cvss: 9.8,
      severity: "Critical",
      published: "2024-06-06",
      modified: "2024-06-10",
      vendor: "PHP Group",
      product: "PHP",
      epss: 0.8245,
      kev: false,
      attackVector: "Network",
      complexity: "Low",
      privilegesRequired: "None",
      userInteraction: "None",
      cwe: "CWE-94 (Improper Control of Generation of Code)",
      description: "An argument injection vulnerability in PHP when running in CGI mode (or on Windows with certain locales like Traditional Chinese, Simplified Chinese, or Japanese) allows an unauthenticated attacker to bypass previous protections (specifically CVE-2012-1823) and execute arbitrary code on the target system via a crafted query string.",
      affectedVersions: "8.1.* < 8.1.29, 8.2.* < 8.2.20, 8.3.* < 8.3.8",
      references: [
        "https://nvd.nist.gov/vuln/detail/CVE-2024-4577",
        "https://devco.re/blog/redteam/reveal-PHP-CGI-argument-injection-vulnerability-CVE-2024-4577-en/",
        "https://www.php.net/ChangeLog-8.php#8.3.8"
      ]
    },
    {
      id: "CVE-2023-20198",
      cvss: 10.0,
      severity: "Critical",
      published: "2023-10-16",
      modified: "2023-10-23",
      vendor: "Cisco Systems",
      product: "IOS XE",
      epss: 0.9654,
      kev: true,
      attackVector: "Network",
      complexity: "Low",
      privilegesRequired: "None",
      userInteraction: "None",
      cwe: "CWE-288 (Authentication Bypass Using an Alternate Path)",
      description: "An authentication bypass vulnerability in the web UI feature of Cisco IOS XE Software allows an unauthenticated, remote attacker to create an account on an affected system with privilege level 15 access. The attacker can then use that account to gain control of the affected system, allowing them to execute arbitrary commands and implant a malicious configuration or implant.",
      affectedVersions: "All physical or virtual Cisco IOS XE devices with Web UI enabled",
      references: [
        "https://nvd.nist.gov/vuln/detail/CVE-2023-20198",
        "https://sec.cloudapps.cisco.com/security/center/content/CiscoSecurityAdvisory/cisco-sa-iosxe-webui-privesc-3738eduz",
        "https://www.cisa.gov/news-events/alerts/2023/10/16/cisco-releases-security-advisory-cisco-ios-xe-software-web-ui-privilege-escalation"
      ]
    },
    {
      id: "CVE-2023-46604",
      cvss: 9.8,
      severity: "Critical",
      published: "2023-10-27",
      modified: "2023-11-15",
      vendor: "Apache Software Foundation",
      product: "ActiveMQ",
      epss: 0.9125,
      kev: true,
      attackVector: "Network",
      complexity: "Low",
      privilegesRequired: "None",
      userInteraction: "None",
      cwe: "CWE-502 (Deserialization of Untrusted Data)",
      description: "Apache ActiveMQ is vulnerable to Remote Code Execution. The OpenWire protocol handler in the broker allows an unauthenticated remote attacker to run arbitrary shell commands by manipulating serialized class types in the OpenWire protocol, causing the broker to instantiate any class on the classpath.",
      affectedVersions: "ActiveMQ < 5.15.16, 5.16.x < 5.16.7, 5.17.x < 5.17.6, 5.18.x < 5.18.3",
      references: [
        "https://nvd.nist.gov/vuln/detail/CVE-2023-46604",
        "https://activemq.apache.org/security-advisories.data/CVE-2023-46604-announcement.txt",
        "https://www.cisa.gov/news-events/alerts/2023/11/02/cisa-adds-one-known-exploited-vulnerability-catalog"
      ]
    },
    {
      id: "CVE-2024-23897",
      cvss: 7.5,
      severity: "High",
      published: "2024-01-24",
      modified: "2024-02-05",
      vendor: "Jenkins",
      product: "Jenkins",
      epss: 0.6124,
      kev: true,
      attackVector: "Network",
      complexity: "Low",
      privilegesRequired: "None",
      userInteraction: "None",
      cwe: "CWE-22 (Improper Limitation of a Pathname to a Restricted Directory)",
      description: "Jenkins 2.441 and earlier, and LTS 2.426.2 and earlier, contains an arbitrary file read vulnerability. The command parser uses the args4j library, which expands '@' followed by a file path to the file's content. This allows an unauthenticated attacker to read arbitrary files on the Jenkins controller file system (such as SSH keys or credentials) and, under certain circumstances, achieve Remote Code Execution.",
      affectedVersions: "<= 2.441, LTS <= 2.426.2",
      references: [
        "https://nvd.nist.gov/vuln/detail/CVE-2024-23897",
        "https://www.jenkins.io/security/advisory/2024-01-24/",
        "https://www.shodan.io/blog/jenkins-cve-2024-23897-vulnerability/"
      ]
    },
    {
      id: "CVE-2023-4863",
      cvss: 8.8,
      severity: "High",
      published: "2023-09-11",
      modified: "2023-09-22",
      vendor: "Google",
      product: "Chrome / libwebp",
      epss: 0.9458,
      kev: true,
      attackVector: "Network",
      complexity: "Low",
      privilegesRequired: "None",
      userInteraction: "Required",
      cwe: "CWE-787 (Out-of-bounds Write)",
      description: "A heap buffer overflow in WebP in Google Chrome prior to 116.0.5845.187 and libwebp before 1.3.2 allowed a remote attacker to perform an out-of-bounds memory write via a crafted HTML page. This vulnerability has been widely exploited in the wild, affecting numerous applications that utilize libwebp for image processing.",
      affectedVersions: "Chrome < 116.0.5845.187, libwebp < 1.3.2",
      references: [
        "https://nvd.nist.gov/vuln/detail/CVE-2023-4863",
        "https://chromereleases.googleblog.com/2023/09/stable-channel-update-for-desktop_11.html",
        "https://www.cisa.gov/known-exploited-vulnerabilities-catalog"
      ]
    },
    {
      id: "CVE-2024-0193",
      cvss: 7.8,
      severity: "High",
      published: "2024-01-09",
      modified: "2024-01-16",
      vendor: "Linux Kernel",
      product: "Linux Kernel",
      epss: 0.0841,
      kev: false,
      attackVector: "Local",
      complexity: "Low",
      privilegesRequired: "Low",
      userInteraction: "None",
      cwe: "CWE-416 (Use After Free)",
      description: "A use-after-free vulnerability was found in the Linux kernel's netfilter subsystem in the nft_set_pipapo module. A local attacker with CAP_NET_ADMIN privileges could exploit this vulnerability to escalate privileges to root or cause a system crash (Denial of Service).",
      affectedVersions: "Linux Kernel <= 6.7.0",
      references: [
        "https://nvd.nist.gov/vuln/detail/CVE-2024-0193",
        "https://git.kernel.org/pub/scm/linux/kernel/git/torvalds/linux.git/commit/?id=a329e46ff2e43ff",
        "https://security.netapp.com/advisory/ntap-20240216-0005/"
      ]
    },
    {
      id: "CVE-2023-50164",
      cvss: 9.8,
      severity: "Critical",
      published: "2023-12-07",
      modified: "2023-12-14",
      vendor: "Apache Software Foundation",
      product: "Struts",
      epss: 0.8412,
      kev: true,
      attackVector: "Network",
      complexity: "Low",
      privilegesRequired: "None",
      userInteraction: "None",
      cwe: "CWE-22 (Improper Limitation of a Pathname to a Restricted Directory)",
      description: "An attacker can exploit a path traversal vulnerability in Apache Struts 2.0.0 through 2.5.32 and 6.0.0 through 6.3.0.2 to perform file upload manipulation. By sending a specially crafted request, the attacker can upload a malicious file (such as a webshell) to an arbitrary directory outside the intended upload folder, leading to Remote Code Execution.",
      affectedVersions: "2.0.0 to 2.5.32, 6.0.0 to 6.3.0.2",
      references: [
        "https://nvd.nist.gov/vuln/detail/CVE-2023-50164",
        "https://cwiki.apache.org/confluence/display/WW/S2-066",
        "https://www.cisa.gov/news-events/alerts/2023/12/11/cisa-adds-one-known-exploited-vulnerability-catalog"
      ]
    },
    {
      id: "CVE-2024-2961",
      cvss: 7.5,
      severity: "High",
      published: "2024-04-26",
      modified: "2024-05-02",
      vendor: "GNU",
      product: "glibc",
      epss: 0.4578,
      kev: false,
      attackVector: "Network",
      complexity: "Low",
      privilegesRequired: "None",
      userInteraction: "None",
      cwe: "CWE-122 (Heap-based Buffer Overflow)",
      description: "The iconv function in the GNU C Library (glibc) before 2.39 is vulnerable to a heap-based buffer overflow. When converting strings to the ISO-2022-CN-EXT charset, iconv can write out of bounds. This can lead to a crash or, under specific conditions when combined with certain PHP applications, remote code execution (such as in the case of roundcube email).",
      affectedVersions: "< 2.39",
      references: [
        "https://nvd.nist.gov/vuln/detail/CVE-2024-2961",
        "https://sourceware.org/bugzilla/show_bug.cgi?id=31664",
        "https://www.ambionics.io/blog/iconv-cve-2024-2961-p1"
      ]
    },
    {
      id: "CVE-2023-22527",
      cvss: 10.0,
      severity: "Critical",
      published: "2024-01-16",
      modified: "2024-01-22",
      vendor: "Atlassian",
      product: "Confluence Data Center / Server",
      epss: 0.9312,
      kev: true,
      attackVector: "Network",
      complexity: "Low",
      privilegesRequired: "None",
      userInteraction: "None",
      cwe: "CWE-74 (Improper Neutralization of Special Elements in Output)",
      description: "A template injection vulnerability in Confluence Data Center and Server allows an unauthenticated attacker to execute arbitrary code. The vulnerability lies in an older version of the OGNL library used by Confluence, which allows attackers to construct payloads that bypass Confluence sandbox protections and execute system commands.",
      affectedVersions: "8.0.x, 8.1.x, 8.2.x, 8.3.x, 8.4.x, 8.5.0-8.5.3",
      references: [
        "https://nvd.nist.gov/vuln/detail/CVE-2023-22527",
        "https://confluence.atlassian.com/security/confluence-data-center-and-server-security-advisory-january-16-2024-1333262735.html",
        "https://www.shadowserver.org/news/active-exploitation-of-atlassian-confluence-cve-2023-22527/"
      ]
    },
    {
      id: "CVE-2024-22252",
      cvss: 9.3,
      severity: "Critical",
      published: "2024-03-05",
      modified: "2024-03-12",
      vendor: "VMware",
      product: "ESXi / Workstation / Fusion",
      epss: 0.7412,
      kev: true,
      attackVector: "Local",
      complexity: "Low",
      privilegesRequired: "None",
      userInteraction: "None",
      cwe: "CWE-416 (Use After Free)",
      description: "VMware ESXi, Workstation, and Fusion contain a use-after-free vulnerability in the XHCI USB controller. A malicious actor with local administrative privileges on a virtual machine may exploit this issue to execute code as the VM's VMX process on the host. On ESXi, the exploitation is contained within the VMX sandbox, whereas on Workstation and Fusion, it may lead to code execution on the machine where Workstation or Fusion is running.",
      affectedVersions: "ESXi 7.0/8.0, Workstation 17.x, Fusion 13.x",
      references: [
        "https://nvd.nist.gov/vuln/detail/CVE-2024-22252",
        "https://www.vmware.com/security/advisories/VMSA-2024-0006.html",
        "https://www.cisa.gov/news-events/alerts/2024/03/06/cisa-adds-one-known-exploited-vulnerability-catalog"
      ]
    },
    {
      id: "CVE-2023-49103",
      cvss: 10.0,
      severity: "Critical",
      published: "2023-11-21",
      modified: "2023-11-28",
      vendor: "ownCloud",
      product: "graphapi",
      epss: 0.9415,
      kev: true,
      attackVector: "Network",
      complexity: "Low",
      privilegesRequired: "None",
      userInteraction: "None",
      cwe: "CWE-200 (Exposure of Sensitive Information to an Unauthorized Actor)",
      description: "An information disclosure vulnerability in the ownCloud 'graphapi' app allows an unauthenticated attacker to access PHP environment variables (via phpinfo). In containerized environments, these environment variables frequently contain sensitive credentials, including the ownCloud admin password, mail server credentials, database passwords, and object store access keys.",
      affectedVersions: "graphapi 0.2.0 to 0.3.0",
      references: [
        "https://nvd.nist.gov/vuln/detail/CVE-2023-49103",
        "https://owncloud.com/security-advisories/disclosure-of-sensitive-credentials-and-configuration-in-containerized-deployments/",
        "https://www.cisa.gov/known-exploited-vulnerabilities-catalog"
      ]
    },
    {
      id: "CVE-2024-21887",
      cvss: 9.1,
      severity: "Critical",
      published: "2024-01-11",
      modified: "2024-01-25",
      vendor: "Ivanti",
      product: "Connect Secure / Policy Secure",
      epss: 0.9682,
      kev: true,
      attackVector: "Network",
      complexity: "Low",
      privilegesRequired: "High",
      userInteraction: "None",
      cwe: "CWE-78 (Improper Neutralization of Special Elements used in an OS Command)",
      description: "A command injection vulnerability in the web components of Ivanti Connect Secure (9.x, 22.x) and Ivanti Policy Secure allows an authenticated administrator to send a crafted request and execute arbitrary commands on the appliance with root privileges. This vulnerability, when combined with the authentication bypass CVE-2023-46805, allows unauthenticated remote code execution on the appliance.",
      affectedVersions: "9.x, 22.x",
      references: [
        "https://nvd.nist.gov/vuln/detail/CVE-2024-21887",
        "https://forums.ivanti.com/s/article/KB-CVE-2023-46805-Information-Disclosure-CVE-2024-21887-Command-Injection-for-Ivanti-Connect-Secure-and-Ivanti-Policy-Secure-Gateways",
        "https://www.cisa.gov/news-events/directives/ed-24-01-mitigate-ivanti-connect-secure-and-ivanti-policy-secure-vulnerabilities"
      ]
    },
    {
      id: "CVE-2024-20666",
      cvss: 7.8,
      severity: "High",
      published: "2024-01-09",
      modified: "2024-01-16",
      vendor: "Microsoft",
      product: "Windows / BitLocker",
      epss: 0.1245,
      kev: true,
      attackVector: "Physical",
      complexity: "Low",
      privilegesRequired: "None",
      userInteraction: "None",
      cwe: "CWE-287 (Improper Authentication)",
      description: "A security feature bypass vulnerability in Microsoft Windows BitLocker allows an attacker with physical access to a powered-off or locked device to bypass the BitLocker device encryption. The vulnerability lies in the Windows Recovery Environment (WinRE), which can be abused to access encrypted data.",
      affectedVersions: "Windows 10, Windows 11, Windows Server 2022",
      references: [
        "https://nvd.nist.gov/vuln/detail/CVE-2024-20666",
        "https://msrc.microsoft.com/update-guide/vulnerability/CVE-2024-20666",
        "https://www.cisa.gov/known-exploited-vulnerabilities-catalog"
      ]
    }
  ],
  
  news: [
    {
      id: "news-1",
      title: "CISA Warns of Active Exploitation of Critical ConnectWise ScreenConnect Vulnerability",
      source: "CISA Alerts",
      date: "2024-02-23",
      summary: "CISA has added CVE-2024-1709, an authentication bypass vulnerability in ConnectWise ScreenConnect, to its Known Exploited Vulnerabilities catalog. Threat actors are actively leveraging this flaw to gain initial access, deploy ransomware, and establish persistent backdoors on target networks. Immediate patching is advised.",
      cves: ["CVE-2024-1709"],
      vendor: "ConnectWise"
    },
    {
      id: "news-2",
      title: "XZ Utils Backdoor: How a Years-Long Social Engineering Campaign Almost Compromised Linux",
      source: "Hacker News",
      date: "2024-03-31",
      summary: "A detailed analysis of CVE-2024-3094 reveals a highly sophisticated backdoor planted in the xz compression utility. The attacker, operating under the alias Jia Tan, spent over two years contributing to the project, gaining trust, and eventually inserting a complex multi-stage payload that hijacked sshd. The backdoor was caught by a Microsoft developer who noticed a 500ms latency spike in SSH logins.",
      cves: ["CVE-2024-3094"],
      vendor: "XZ Utils"
    },
    {
      id: "news-3",
      title: "State-Sponsored Groups Exploit Palo Alto Networks GlobalProtect Zero-Day",
      source: "Volexity Threat Research",
      date: "2024-04-13",
      summary: "Security researchers have identified a state-sponsored threat group, dubbed UTA0218, exploiting a zero-day command injection vulnerability (CVE-2024-3400) in Palo Alto Networks PAN-OS firewalls. The attackers are utilizing the access to extract configuration data, move laterally within corporate networks, and deploy custom backdoors.",
      cves: ["CVE-2024-3400"],
      vendor: "Palo Alto Networks"
    },
    {
      id: "news-4",
      title: "Citrix Bleed Vulnerability Exploit Chain Disrupted by Joint Agency Operations",
      source: "BleepingComputer",
      date: "2023-11-30",
      summary: "The FBI, CISA, and international partners have released a joint advisory regarding the LockBit 3.0 ransomware group's exploitation of 'Citrix Bleed' (CVE-2023-4966). The advisory provides indicators of compromise (IOCs) and remediation steps. Despite patches being available since October, thousands of internet-facing NetScaler gateways remain unpatched.",
      cves: ["CVE-2023-4966"],
      vendor: "Citrix"
    },
    {
      id: "news-5",
      title: "New PHP CGI Argument Injection Vulnerability Threatens Windows Web Servers",
      source: "DEVCORE Blog",
      date: "2024-06-07",
      summary: "Researchers have disclosed CVE-2024-4577, a critical argument injection vulnerability in PHP that allows unauthenticated remote code execution on Windows installations. The vulnerability bypasses security measures implemented in 2012. Exploits have already been released publicly, and active scanning has been detected.",
      cves: ["CVE-2024-4577"],
      vendor: "PHP Group"
    },
    {
      id: "news-6",
      title: "WinRAR Zero-Day Used in Cyber Espionage Campaigns Targeting Traders",
      source: "Group-IB Research",
      date: "2023-08-25",
      summary: "Since April 2023, threat actors have been exploiting a zero-day vulnerability in WinRAR (CVE-2023-38831) to distribute malware. The attacks target financial traders, convincing them to open ZIP files containing malicious folders disguised as PDF documents. Opening the file triggers the installation of DarkMe, GuLoader, or Remcos RAT.",
      cves: ["CVE-2023-38831"],
      vendor: "RARLAB"
    },
    {
      id: "news-7",
      title: "Atlassian Urges Customers to Patch Confluence RCE Immediately",
      source: "BleepingComputer",
      date: "2024-01-18",
      summary: "Atlassian has issued an urgent warning for a critical remote code execution vulnerability (CVE-2023-22527) affecting older versions of Confluence Data Center and Server. Threat intelligence feeds show active, automated exploitation attempts originating from hundreds of unique IP addresses, attempting to install cryptocurrency miners.",
      cves: ["CVE-2023-22527"],
      vendor: "Atlassian"
    },
    {
      id: "news-8",
      title: "Ivanti VPN Appliances Targeted by Mass Exploitation Campaign",
      source: "KrebsOnSecurity",
      date: "2024-01-20",
      summary: "Organizations worldwide are racing to secure Ivanti Connect Secure VPN appliances. A combination of an authentication bypass (CVE-2023-46805) and a command injection vulnerability (CVE-2024-21887) is being exploited by Chinese state-aligned espionage groups and cybercriminals to steal credentials and compromise internal networks.",
      cves: ["CVE-2024-21887"],
      vendor: "Ivanti"
    }
  ],
  
  timeline: [
    {
      id: "time-1",
      time: "10 minutes ago",
      type: "critical",
      title: "Active Scanning Detected for CVE-2024-4577",
      description: "Our honeypots registered a 240% spike in malicious requests targeting PHP CGI configurations on Windows hosts."
    },
    {
      id: "time-2",
      time: "2 hours ago",
      type: "warning",
      title: "CISA KEV Update",
      description: "Added CVE-2024-3400 (Palo Alto PAN-OS Command Injection) to the CISA Known Exploited Vulnerabilities Catalog."
    },
    {
      id: "time-3",
      time: "5 hours ago",
      type: "info",
      title: "New Threat Advisory Published",
      description: "Released comprehensive analysis of the XZ Utils backdoor (CVE-2024-3094) including indicators of compromise."
    },
    {
      id: "time-4",
      time: "1 day ago",
      type: "success",
      title: "WinRAR Patches Deployed",
      description: "Automatic update completed for 98% of internal endpoints, mitigating exposure to CVE-2023-38831."
    },
    {
      id: "time-5",
      time: "1 day ago",
      type: "critical",
      title: "New Ransomware Campaign",
      description: "LockBit 3.0 observed utilizing Citrix Bleed (CVE-2023-4966) to compromise financial sector networks."
    },
    {
      id: "time-6",
      time: "2 days ago",
      type: "info",
      title: "EPSS Score Recalculation",
      description: "EPSS score for CVE-2024-1709 (ScreenConnect) increased from 0.84 to 0.95 due to widespread exploitation."
    }
  ]
};

// Make it available in browser globally
if (typeof window !== "undefined") {
  window.mockData = mockData;
}
if (typeof module !== "undefined") {
  module.exports = mockData;
}
