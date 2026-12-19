export function buildPortfolioContext(resume) {
  const proExp = resume.experience
    .filter((e) => e.type === "professional")
    .map(
      (e) =>
        `- ${e.role} at ${e.company} (${e.period})${
          e.highlights?.length ? `:\n  • ${e.highlights.join("\n  • ")}` : ""
        }`
    )
    .join("\n");

  const campusExp = resume.experience
    .filter((e) => e.type === "campus")
    .map(
      (e) =>
        `- ${e.role} at ${e.company} (${e.period})${
          e.highlights?.length ? `: ${e.highlights.join(" ")}` : ""
        }`
    )
    .join("\n");

  const projects = resume.projects
    .map(
      (p) =>
        `- ${p.name}${p.period ? ` (${p.period})` : ""}: ${p.desc} [Stack: ${p.tags.join(
          ", "
        )}]${p.link ? ` | Live: ${p.link}` : ""}${p.repo ? ` | Repo: ${p.repo}` : ""}${
          p.highlights?.length ? `\n  • ${p.highlights.join("\n  • ")}` : ""
        }`
    )
    .join("\n");

  const practice = resume.practice
    .map(
      (pr) =>
        `- ${pr.title} (${pr.org}): ${pr.steps.join(" -> ")} | Result: ${pr.result}`
    )
    .join("\n");

  const honors = resume.honors
    .map(
      (h) =>
        `- ${h.title} — ${h.org} (${h.period}): ${h.result}${
          h.highlights?.length ? ` (${h.highlights.join(" ")})` : ""
        }`
    )
    .join("\n");

  return [
    `NAME: ${resume.name}`,
    `TITLE: ${resume.title} (${resume.role})`,
    `SUMMARY: ${resume.summary}`,
    `LOCATION: ${resume.contact.location}`,
    `CONTACT: Email ${resume.contact.email} | LinkedIn ${resume.contact.linkedin} | GitHub ${resume.contact.github} | Website ${resume.contact.website} | CV PDF: /resume.pdf`,
    `EDUCATION: ${resume.education.degree} at ${resume.education.school} (${resume.education.period}), GPA ${resume.education.gpa}. Relevant coursework: ${resume.education.coursework.join(", ")}.`,
    `SKILLS: ${resume.skills.join(", ")}.`,
    `FOCUS AREAS:\n${resume.focus.map((f) => `- ${f.title} (${f.stack.join(", ")}): ${f.desc}`).join("\n")}`,
    `PROFESSIONAL EXPERIENCE:\n${proExp}`,
    `SYSTEM ARCHITECTURE / APPLIED PRACTICE:\n${practice}`,
    `FEATURED PROJECTS:\n${projects}`,
    `CERTIFICATIONS:\n${resume.certifications.map((c) => `- ${c}`).join("\n")}`,
    `HONORS & SCHOLARSHIPS:\n${honors}`,
    `CAMPUS & ORGANIZATION EXPERIENCE:\n${campusExp}`,
  ].join("\n\n");
}

export function detectIndonesian(text) {
  const q = ` ${String(text || "").toLowerCase()} `;
  const idSignals = [
    " apa ",
    " siapa ",
    " bagaimana ",
    " gimana ",
    " dimana ",
    " di mana ",
    " kapan ",
    " berapa ",
    " mana ",
    " bisa ",
    " boleh ",
    " tolong ",
    " ceritakan ",
    " jelaskan ",
    " proyek",
    " projek",
    " pengalaman",
    " kuliah",
    " kampus",
    " magang",
    " kontak",
    " hubungi",
    " keahlian",
    " sertifikat",
    " sertifikasi",
    " prestasi",
    " beasiswa",
    " organisasi",
    " tentang ",
    " halo",
    " hai",
    " selamat ",
    " terima kasih",
    " makasih",
    " kamu ",
    " anda ",
    " saya ",
    " punya ",
    " saja ",
    " aja ",
    " dong",
    " sih",
    " gak ",
    " nggak ",
    " tidak ",
    " yang ",
    " dan ",
    " untuk ",
    " dengan ",
    " dari ",
  ];
  return idSignals.some((w) => q.includes(w));
}

export function localFallbackReply(message, resume) {
  const q = String(message || "").toLowerCase().trim();
  const isId = detectIndonesian(q);

  // Greeting
  if (/^(hi|hello|hey|halo|hai|pagi|siang|sore|malam|assalamualaikum)\b/.test(q) && q.length < 36) {
    return isId
      ? `Halo! Saya asisten AI portofolio **${resume.name}** (${resume.role}). Anda bisa menanyakan tentang proyek AI/LLM, pengalaman magang (AAM, Komdigi, OJK), skill teknis, pendidikan di ITS, atau cara menghubungi Felda.`
      : `Hi! I'm **${resume.name}**'s portfolio assistant (${resume.role}). Feel free to ask about his AI/LLM projects, internships (AAM, Komdigi, OJK), technical stack, ITS education, or how to get in touch.`;
  }

  // Specific project lookups
  const projectChecks = [
    { match: /pad|child|komdigi.*project|ministral|keyword generator/, idx: 0 },
    { match: /astl|it pln|pln|selection|ujian|asisten lab/, idx: 1 },
    { match: /task manager|nestjs|typeorm/, idx: 2 },
    { match: /x-?ray|chest|atelectasis|hugging\s?face/, idx: 3 },
    { match: /fraud|credit card|kartu kredit|railway/, idx: 4 },
    { match: /nyepi|museum|3d|webgl|three\.?js|ogoh/, idx: 5 },
  ];
  for (const check of projectChecks) {
    if (check.match.test(q) && resume.projects[check.idx]) {
      const p = resume.projects[check.idx];
      const bullets = p.highlights?.map((h) => `- ${h}`).join("\n") || "";
      return isId
        ? `**${p.name}**${p.period ? ` (${p.period})` : ""}\n${p.desc}\n${bullets ? `\n${bullets}\n` : ""}\nTech stack: ${p.tags.join(", ")}.${p.link ? `\nLive demo: ${p.link}` : ""}${p.repo ? `\nGitHub: ${p.repo}` : ""}`
        : `**${p.name}**${p.period ? ` (${p.period})` : ""}\n${p.desc}\n${bullets ? `\n${bullets}\n` : ""}\nStack: ${p.tags.join(", ")}.${p.link ? `\nLive demo: ${p.link}` : ""}${p.repo ? `\nGitHub: ${p.repo}` : ""}`;
    }
  }

  // Specific experience lookups
  if (/aam|anugrah argon|ginka|mcp|knowledge graph|neo4j/.test(q)) {
    const exp = resume.experience[0];
    return isId
      ? `Di **${exp.company}** sebagai **${exp.role}** (${exp.period}), Felda mengerjakan:\n${exp.highlights.map((h) => `- ${h}`).join("\n")}`
      : `At **${exp.company}** as a **${exp.role}** (${exp.period}), Felda worked on:\n${exp.highlights.map((h) => `- ${h}`).join("\n")}`;
  }
  if (/komdigi|aitf|talent factory|fine-?tun/.test(q)) {
    const exp = resume.experience[2];
    return isId
      ? `Di **${exp.company}** sebagai **${exp.role}** (${exp.period}):\n${exp.highlights.map((h) => `- ${h}`).join("\n")}`
      : `At **${exp.company}** as **${exp.role}** (${exp.period}):\n${exp.highlights.map((h) => `- ${h}`).join("\n")}`;
  }
  if (/ojk|quality assurance|\bqa\b/.test(q)) {
    const exp = resume.experience[3];
    return isId
      ? `Di **${exp.company}** sebagai **${exp.role}** (${exp.period}):\n${exp.highlights.map((h) => `- ${h}`).join("\n")}`
      : `At **${exp.company}** as **${exp.role}** (${exp.period}):\n${exp.highlights.map((h) => `- ${h}`).join("\n")}`;
  }

  // Contact / hire / CV
  if (/contact|kontak|hubungi|email|linkedin|github|hire|rekru|cv|resume|wa|whatsapp|phone|telepon/.test(q)) {
    return isId
      ? `Anda dapat menghubungi **${resume.name}** melalui:\n- Email: ${resume.contact.email}\n- LinkedIn: ${resume.contact.linkedin}\n- GitHub: ${resume.contact.github}\n- Lokasi: ${resume.contact.location}\n\nCV lengkap juga tersedia langsung di tombol **Download CV** pada halaman ini.`
      : `You can reach **${resume.name}** via:\n- Email: ${resume.contact.email}\n- LinkedIn: ${resume.contact.linkedin}\n- GitHub: ${resume.contact.github}\n- Location: ${resume.contact.location}\n\nHis full resume is also available via the **Resume / CV** button on this page.`;
  }

  // Projects overview
  if (/project|proyek|projek|portofolio|portfolio|karya|aplikasi|build|built/.test(q)) {
    const list = resume.projects
      .map((p) => `- **${p.name}** (${p.tags.join(", ")})`)
      .join("\n");
    return isId
      ? `Felda memiliki **${resume.projects.length} proyek unggulan** yang sudah live:\n${list}\n\nTanyakan nama proyek tertentu (misalnya *PAD*, *ASTL*, atau *Fraud Detection*) untuk melihat detail dan link demonya!`
      : `Felda has **${resume.projects.length} live featured projects**:\n${list}\n\nAsk about any specific project (e.g., *PAD*, *ASTL*, or *Fraud Detection*) for full details and links!`;
  }

  // Experience / Internships
  if (/experience|pengalaman|magang|intern|kerja|work|karir|career|organisasi|org|genbi|schematics|asdos|teaching/.test(q)) {
    const pro = resume.experience
      .filter((e) => e.type === "professional")
      .map((e) => `- **${e.role}** — ${e.company} (${e.period})`)
      .join("\n");
    return isId
      ? `Pengalaman profesional Felda saat ini:\n${pro}\n\nSelain itu, ia juga aktif di organisasi kampus seperti **GenBI Komisariat ITS** (Vice Head Org Dev) dan **Schematics ITS 2025** (Manager Seminar).`
      : `Felda's professional experience includes:\n${pro}\n\nHe has also held campus leadership roles including **GenBI ITS** (Vice Head, Org Dev) and **Schematics ITS 2025** (Seminar Manager).`;
  }

  // Skills & tech stack
  if (/skill|stack|tech|bahasa|language|tools|keahlian|bisa apa|kemampuan|python|golang|\bgo\b|sql|llm|rag/.test(q)) {
    const areas = resume.focus
      .map((f) => `- **${f.title}:** ${f.stack.join(", ")}`)
      .join("\n");
    return isId
      ? `Fokus teknis dan tech stack utama Felda:\n${areas}\n\nSkill lainnya termasuk ${resume.skills.slice(0, 12).join(", ")}, serta pengembangan web dengan ReactJS & NestJS.`
      : `Felda's core technical focus and stack:\n${areas}\n\nAdditional skills include ${resume.skills.slice(0, 12).join(", ")}, plus full-stack development with ReactJS & NestJS.`;
  }

  // Education
  if (/educat|pendidikan|kuliah|kampus|its|ipk|gpa|jurusan|semester|degree|major|lulus/.test(q)) {
    const ed = resume.education;
    return isId
      ? `Felda menempuh pendidikan **${ed.degree}** di **${ed.school}** (${ed.period}) dengan IPK **${ed.gpa}**.\nMata kuliah relevan: ${ed.coursework.join(", ")}.`
      : `Felda is pursuing a **${ed.degree}** at **${ed.school}** (${ed.period}) with a GPA of **${ed.gpa}**.\nRelevant coursework: ${ed.coursework.join(", ")}.`;
  }

  // Certifications & Honors
  if (/certif|sertif|honor|award|prestasi|juara|compfest|beasiswa|scholarship|bank indonesia/.test(q)) {
    const honors = resume.honors.map((h) => `- **${h.title}** (${h.org}, ${h.period})`).join("\n");
    const certs = resume.certifications.slice(0, 4).map((c) => `- ${c}`).join("\n");
    return isId
      ? `**Prestasi & Beasiswa:**\n${honors}\n\n**Sertifikasi utama (${resume.certifications.length} total):**\n${certs}`
      : `**Honors & Scholarships:**\n${honors}\n\n**Key Certifications (${resume.certifications.length} total):**\n${certs}`;
  }

  // About / Summary fallback
  if (/who|siapa|about|tentang|profil|profile|summary|ringkas|felda/.test(q)) {
    return isId
      ? `**${resume.name}** adalah mahasiswa tingkat akhir Teknik Informatika ITS Surabaya (IPK ${resume.education.gpa}) dengan fokus Data Science & AI/LLM. Saat ini magang sebagai **Data Scientist Intern di PT Anugrah Argon Medica**, membangun platform agentic-AI (Knowledge Graph Neo4j & Go MCP server), serta sebelumnya menjadi AI/LLM Engineer di Komdigi AITF dan QA Intern di OJK.`
      : `**${resume.name}** — ${resume.summary}`;
  }

  // Generic polite fallback
  return isId
    ? `Saya bisa membantu menjawab informasi seputar portofolio **${resume.name}**, seperti:\n- Proyek unggulan (PAD, ASTL Lab Selection, Fraud Detection, dll.)\n- Pengalaman magang (PT Anugrah Argon Medica, Komdigi AITF, OJK, Asdos ITS)\n- Tech stack, sertifikasi, prestasi (COMPFEST 17, Beasiswa BI), dan kontak.\n\nCoba tanyakan salah satu topik tersebut, atau hubungi Felda langsung di ${resume.contact.email}.`
    : `I can help answer questions about **${resume.name}**'s portfolio, including:\n- Featured projects (PAD, ASTL Lab Selection, Fraud Detection, etc.)\n- Internships & roles (PT Anugrah Argon Medica, Komdigi AITF, OJK, ITS TA)\n- Tech stack, certifications, honors (COMPFEST 17, Bank Indonesia Scholarship), and contact info.\n\nTry asking about any of those topics, or reach Felda directly at ${resume.contact.email}.`;
}
