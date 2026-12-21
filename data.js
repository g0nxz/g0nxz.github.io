/* Configuración central del portfolio — edita aquí tus enlaces públicos */
window.PORTFOLIO = {
  handle: "g0nxz",
  name: "Xavi Siles",
  role: "Offensive Security & Systems",
  location: "Barcelona, España",
  status: "CPTS Certificado · Preparando OSCP (PEN-200)",
  headline: "Ciberseguridad ofensiva, sistemas Linux y tooling propio.",
  bio: "Estudiante del Grado en Ciberseguridad (UNIR) y certificado HTB CPTS & eJPT. Me enfoco en pentesting web y Active Directory, desarrollo de utilidades de red/entorno en Go y Rust, y administración endurecida de servidores Linux.",
  links: {
    github: "https://github.com/g0nxz",
    linkedin: "https://www.linkedin.com/in/xavi-siles/", // <-- ajusta a tu slug real de LinkedIn
    htb: "https://app.hackthebox.com/",                  // <-- opcional: tu perfil público de HTB
    email: ""                                            // <-- opcional: correo de contacto profesional
  },
  stats: [
    { value: "CPTS", label: "HTB Certified" },
    { value: "eJPT", label: "INE Security" },
    { value: "OSCP", label: "PEN-200 en curso" },
    { value: "Go / Rust", label: "Tooling & Linux" }
  ],
  stack: [
    "Pentesting Web (OWASP / Burp)", "Active Directory & Pivoting",
    "Linux (Arch / Kali / Fedora)", "Go & Rust", "Java & Python",
    "Docker & Hardening", "Caddy / Reverse Proxy", "DNSSEC & Tailscale"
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
      id: "pivox",
      name: "pivox",
      lang: "Rust",
      tone: "am",
      visibility: "Tooling ofensivo",
      desc: "Proxy SOCKS5, port-forwarder y túnel de pivoting TLS multiplexado escrito en Rust para moverse entre segmentos de red en laboratorios de pentesting sin dependencias externas.",
      tags: ["Rust", "SOCKS5", "TLS", "Multiplexing", "Networking"],
      repo: ""
    },
    {
      id: "hyprdeck",
      name: "hyprdeck",
      lang: "Go",
      tone: "cy",
      visibility: "Infraestructura Linux",
      desc: "Gestor declarativo de perfiles de entorno para Hyprland en Go con cliente IPC Unix nativo, control de stacks Docker Compose, integración con Waybar JSON y pruebas con detector de carreras (-race).",
      tags: ["Go", "Hyprland IPC", "Docker", "Wayland", "CLI"],
      repo: ""
    },
    {
      id: "homelab",
      name: "Homelab 24/7 Endurecido",
      lang: "Linux · Docker",
      tone: "em",
      visibility: "Arquitectura",
      desc: "Servidor bare-metal con Fedora Server, reverse proxy Caddy HTTPS con CA interna, AdGuard Home DoH/DoT + DNSSEC, docker-socket-proxy de solo lectura, fail2ban, backups cifrados 3-2-1 y apps web propias sin frameworks.",
      tags: ["Fedora", "Caddy", "DNSSEC", "Hardening", "Restic", "n8n"],
      writeup: "homelab-endurecido-24-7"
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
