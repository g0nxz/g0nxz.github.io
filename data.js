/* Configuración central del portfolio — edita aquí tus enlaces públicos */
window.PORTFOLIO = {
  handle: "g0nxz",
  name: "Xavi Siles",
  role: "Offensive Security & Systems",
  location: "Barcelona, España",
  status: "CPTS Certificado · Preparando OSCP (PEN-200)",
  headline: "Ciberseguridad ofensiva, sistemas Linux y homelab endurecido.",
  bio: "Estudiante del Grado en Ciberseguridad (UNIR) y certificado HTB CPTS & eJPT. Me enfoco en pentesting web y Active Directory, administración endurecida de servidores Linux y entornos reproducibles en Arch y Kali.",
  links: {
    github: "https://github.com/g0nxz",
    linkedin: "https://www.linkedin.com/in/xavier-siles-pulido/",
    htb: "https://profile.hackthebox.com/profile/019df51a-2e80-73a6-903a-c99e72e796d6",
    email: ""
  },
  stats: [
    { value: "CPTS", label: "HTB Certified" },
    { value: "eJPT", label: "INE Security" },
    { value: "OSCP", label: "PEN-200 en curso" },
    { value: "Linux", label: "Homelab & Dotfiles" }
  ],
  stack: [
    "Pentesting Web (OWASP / Burp)", "Active Directory & Pivoting",
    "Wazuh SIEM & Purple Team", "Linux (Kali / Fedora / Arch)",
    "Proxmox VE & OPNsense", "Docker, Exegol & Hardening",
    "Caddy HTTPS & DNSSEC", "Tailscale Split DNS", "Python, Java & Bash"
  ],
  certifications: [
    {
      code: "HTB CPTS",
      title: "Certified Penetration Testing Specialist",
      issuer: "Hack The Box",
      status: "Certificado",
      tone: "em",
      date: "Oct 2026",
      desc: "Evaluación práctica intensiva de pentesting de red, aplicaciones web, Active Directory, movimiento lateral y redacción de informe profesional."
    },
    {
      code: "eJPT",
      title: "Junior Penetration Tester",
      issuer: "INE Security",
      status: "Certificado",
      tone: "em",
      date: "Completada",
      desc: "Fundamentos de evaluación de vulnerabilidades, enumeración de servicios, explotación básica y pivoting en entornos de laboratorio."
    },
    {
      code: "OSCP",
      title: "Offensive Security Certified Professional (PEN-200)",
      issuer: "OffSec",
      status: "En curso",
      tone: "cy",
      date: "Objetivo actual",
      desc: "Preparación activa combinando módulos PEN-200, máquinas tipo examen y metodología propia documentada en Obsidian."
    },
    {
      code: "CWES / BSCP",
      title: "Web Exploitation Specialist & Burp Suite Certified Practitioner",
      issuer: "HTB Academy · PortSwigger",
      status: "En progreso",
      tone: "vi",
      date: "Especialización Web",
      desc: "Profundización en explotación web avanzada (XSS, SSRF, SSTI, XXE, deserialización, IDOR, OAuth y APIs) sobre PortSwigger Labs y HTB Academy."
    },
    {
      code: "Grado UNIR",
      title: "Grado en Ciberseguridad",
      issuer: "Universidad Internacional de La Rioja",
      status: "En curso",
      tone: "am",
      date: "2.º curso",
      desc: "Base formal de ingeniería del software, estructuras de datos en Java puro, redes, criptografía y seguridad de sistemas."
    }
  ],
  projects: [
    {
      id: "homelab",
      name: "Homelab & Lab Ofensivo en 3 Nodos",
      lang: "Linux · Proxmox · Docker",
      tone: "em",
      visibility: "Arquitectura",
      desc: "Infraestructura de 3 nodos: servidor 24/7 endurecido (Fedora, Caddy HTTPS con CA interna, AdGuard DNSSEC, Split DNS, Beszel, backups 3-2-1 Restic), hipervisor Proxmox VE 9 (OPNsense, labs Web/API y Wazuh SIEM con telemetría MITRE ATT&CK) y estación Kali GPU con Exegol y NFS.",
      tags: ["Proxmox", "Fedora", "OPNsense", "Caddy", "DNSSEC", "Wazuh", "Restic"],
      writeup: "laboratorio-ofensivo-3-nodos-proxmox"
    },
    {
      id: "dotfiles",
      name: "dotfiles-hyprland",
      lang: "Lua · Shell",
      tone: "vi",
      visibility: "Público en GitHub",
      desc: "Configuración reproducible de escritorio Wayland/Hyprland (migrada a hyprland.lua), pywal, tmux y utilidades modernas de terminal para entornos Arch y Kali Linux.",
      tags: ["Hyprland", "Lua", "Wayland", "Arch", "Kali"],
      repo: "https://github.com/g0nxz/dotfiles-hyprland"
    }
  ]
};
