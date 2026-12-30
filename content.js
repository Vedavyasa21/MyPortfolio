// Single source of truth for both sites. Edit facts here only.
// Exception: /profile/ is plain HTML for recruiters. Change facts there by hand and print its PDFs again.
// Status labels are deliberate: don't upgrade "Concept" / "Baseline" / "Exploring" without evidence.
window.CONTENT = {
  profile: {
    name: 'Pasupuleti Veda Vyasa',
    short: 'Veda Vyasa',
    handle: 'Vedavyasa',
    headline: 'Technology Builder',
    roles: ['Embedded Systems', 'AI Engineering', 'Software Development', 'Creative Technology'],
    degree: 'B.Tech, Electronics & Communication Engineering',
    university: 'KL University',
    years: '2024 — 2028',
    location: 'Vijayawada, India',
    intro: 'ECE student building at the intersection of electronics, intelligent systems and software — from microcontroller firmware to AI agents.',
    about: [
      "I'm Pasupuleti Veda Vyasa, an Electronics and Communication Engineering student at KL University with a strong interest in Embedded Systems, Artificial Intelligence and Software Development.",
      'My interests lie where hardware meets software: how intelligent systems are designed, built and applied to real problems. My work spans microcontroller programming, Python applications, LLM and RAG experiments, and full-stack web development.',
      'My major ongoing project is Scout, an open-source AI desktop assistant that understands instructions, operates applications and works across multiple AI models. Alongside engineering, I build websites, brands and AI-assisted media for real clients.'
    ],
    focus: ['Embedded Systems', 'AI Engineering', 'LLMs & RAG', 'Software Development', 'Computer Architecture', 'Digital Products'],
    goals: ['GATE ECE 2027 preparation', 'Interested in DRDO / ISRO research roles'],
    email: 'vedavyasa21@gmail.com',
    github: 'https://github.com/Vedavyasa21',
    linkedin: 'https://www.linkedin.com/in/vedavyasa',
    portrait: 'assets/portrait.jpg'
  },

  projects: [
    {
      id: 'scout', title: 'Scout', kicker: 'Open-source AI desktop agent', status: 'Ongoing', area: 'AI Engineering · Agentic AI',
      summary: 'A personal desktop assistant for Windows 11 (with Ubuntu/WSL support) that plans and executes tasks from natural language, sees the screen and controls applications.',
      points: [
        'Async, event-driven Python agent orchestration with a multi-LLM provider layer',
        'Tool registry and execution layer; screen capture, UI and browser automation',
        'SQLite persistent memory with optional vector search; ONNX wake-word detection',
        'Principle: verify every action instead of claiming success — permissions enforced in code, not left to the LLM'
      ],
      tech: ['Python', 'asyncio', 'LLMs', 'SQLite', 'ONNX', 'UI Automation']
    },
    {
      id: 'soc', title: 'Multicore SoC Optimization', kicker: 'Task mapping · real-time scheduling · NoC routing', status: 'Research · baseline stage', area: 'Computer Architecture',
      summary: 'Research into communication-aware task mapping, deadline-driven scheduling and congestion-aware Network-on-Chip routing for multicore SoCs, simulated in gem5 with Garnet 2.0.',
      points: [
        'DAG-based workload modelling on a multicore SoC',
        'Metrics: response time, deadline-miss ratio, average and tail packet latency, throughput, fairness, overhead',
        'Setup: gem5 25.1.0.1 on Ubuntu, X86 build, Timing CPU, SimpleBoard + NoCache baseline',
        'Paper version under review — final status not yet confirmed'
      ],
      tech: ['gem5', 'Garnet 2.0', 'Ubuntu', 'Python', 'C++']
    },
    {
      id: 'gas', title: 'Intelligent Gas Monitoring', kicker: 'Sensor detection with proposed edge-AI layer', status: 'Built · AI layer proposed', area: 'IoT · Embedded · Edge AI',
      summary: 'Microcontroller-based gas detection with real-time alerts. Proposed AI extensions: anomaly detection, trend analysis and false-alarm reduction on the edge.',
      points: [
        'Sensor interfacing and real-time alerting on a microcontroller',
        'Proposed: anomaly detection, pattern recognition, IoT dashboard',
        'Honest limit: low-cost MQ sensors are cross-sensitive — not a certified safety or gas-identification system'
      ],
      tech: ['Embedded C', 'MQ Sensors', 'IoT', 'Edge AI']
    },
    {
      id: 'airmouse', title: 'ESP32 Air Mouse', kicker: 'Gesture cursor via sensor fusion', status: 'Built', area: 'Embedded Systems',
      summary: 'Motion-based air mouse using an ESP32 and MPU6050 IMU — gesture-driven cursor control through sensor fusion, no surface needed.',
      points: ['IMU sensor fusion for stable pointer motion', 'ESP32 firmware in Embedded C'],
      tech: ['ESP32', 'MPU6050', 'Embedded C']
    },
    {
      id: 'automation', title: 'AI Content Automation', kicker: 'End-to-end agent pipeline', status: 'Built', area: 'AI Automation',
      summary: 'An n8n + Flowise pipeline that generates content, renders video, adds subtitles and music, and posts to social platforms.',
      points: ['Agent workflow from idea to published post', 'Video render, subtitles and music stages automated'],
      tech: ['n8n', 'Flowise', 'AI Agents']
    },
    {
      id: 'mindspace', title: 'MindSpace', kicker: 'Student mental-health platform', status: 'Built · not deployed', area: 'Full-Stack · Django',
      summary: 'Django web app for student wellbeing — anonymous support, wellness resources and counselling sessions.',
      points: ['Models: AnonymousSupport, WellnessResource, CounselingSession, User', 'Backend and database design in Django'],
      tech: ['Python', 'Django', 'SQL']
    },
    {
      id: 'server', title: 'Self-Hosted Linux Server', kicker: 'Home-lab infrastructure', status: 'Built', area: 'Linux · SysAdmin',
      summary: 'Ubuntu server built from scratch — networking, DNS, reverse proxy and system administration.',
      points: ['Networking, DNS and reverse proxying', 'Day-to-day Linux administration'],
      tech: ['Ubuntu', 'Linux', 'Networking']
    },
    {
      id: 'portal', title: 'University Portal', kicker: 'Django web application', status: 'In progress', area: 'Full-Stack · Django',
      summary: 'A Django-based portal for university workflows. Feature set and deployment still being finalised.',
      points: [], tech: ['Python', 'Django']
    }
  ],

  // Baseline only — not evidence of optimisation.
  research: {
    title: 'gem5 single-core baseline',
    note: 'Recorded baseline before comparative experiments. No optimisation claims until those comparisons exist.',
    stats: [
      { label: 'Simulated instructions', value: '12,208' },
      { label: 'Simulated cycles', value: '2,623,760' },
      { label: 'CPI', value: '214.92' },
      { label: 'IPC', value: '0.0047' }
    ]
  },

  skills: [
    { group: 'Languages', items: ['C / Embedded C', 'Python', 'Java', 'C#', 'HTML · CSS · JavaScript'] },
    { group: 'Embedded & Electronics', items: ['STM32 (HAL, CubeIDE)', 'STM32C031x', 'LPC2148 / ARM7', 'Keil µVision', 'ESP32', 'GPIO · I2C · UART', 'LCD & sensor interfacing'] },
    { group: 'AI & ML', items: ['LLMs & prompt engineering', 'RAG · iterative / multi-step', 'Embeddings & vector DBs', 'AI agents & tool calling', 'ReAct · multi-LLM design', 'Edge AI (exploring)'] },
    { group: 'Software', items: ['Django', 'ASP.NET Web Forms', 'MySQL · Firebase', 'Git & GitHub', 'Linux / Ubuntu', 'Flask · FastAPI · React · Next.js (exploring)'] },
    { group: 'Research Tools', items: ['gem5', 'Garnet 2.0 NoC', 'VS Code', 'STM32CubeIDE'] },
    { group: 'Creative', items: ['Premiere Pro', 'After Effects · AEJuice', 'CapCut', 'Google Veo / Flow', 'Gemini · Claude · AI Studio', 'Figma AI'] }
  ],

  clients: [
    { name: 'Nxvora', tagline: 'Where Strategy Meets Intelligence', url: 'https://nxvora.in', type: 'AI-first marketing agency',
      work: ['Social media & Meta ads', 'AI-assisted reels & creatives', 'Brand identity', 'Prospect research & lead workflows', 'Agency OS concept'] },
    { name: 'Bold Bloom Products', tagline: 'E-commerce & brand design', url: 'https://boldbloom.in', type: 'E-commerce brand',
      work: ['Website redesign', 'E-commerce UI', 'Product posters', 'Diwali buy-2-get-1 campaign', 'Auth migration (email / mobile)'] },
    { name: 'Leasing One Window Solutions', tagline: 'Commercial property leasing · Mohali', url: '', type: 'Real estate',
      work: ['Leasing website', 'ONE — AI real-estate advisor concept', 'Lead interaction'] }
  ],

  others: [
    { name: 'MythoVerse', note: 'Mahabharata-based 70-day content concept' },
    { name: 'Vastu Divine', note: 'Website & digital product work' },
    { name: 'ONE AI Advisor', note: 'Real-estate chatbot concept' },
    { name: 'AI Video Reel', note: 'Short-form, product & promo edits' }
  ],

  creative: {
    statement: 'Realistic, premium visuals with strong storytelling — never obviously AI-generated, always true to the real product.',
    services: ['Short-form social video', 'Product & promotional films', 'AI-assisted scenes & voiceover', 'Motion graphics', 'Colour grading & LUTs']
  },

  achievements: [
    { value: '20+', label: 'Open-source pull requests (Hacktoberfest)' },
    { value: '7+', label: 'PRs merged upstream' },
    { value: 'O', label: 'Grade in Open Source Engineering (24CS02EF)' },
    { value: '2027', label: 'GATE ECE target' }
  ],
  certifications: ['Python Programming & OOP', 'Linux Fundamentals', 'Digital Design & Computer Architecture Lab'],

  courses: [
    { code: '24CS02EF', name: 'Open Source Engineering', note: 'O grade · 10 points' },
    { code: '24CS01EF', name: 'Python Full Stack', note: 'Django, web development' },
    { code: '22CS2231F', name: 'Visual Programming', note: 'C#, ASP.NET Web Forms' },
    { code: 'Lab', name: 'Embedded Systems', note: 'STM32 & LPC2148 lab work' }
  ],

  // Freelance studio site (root index.html). Paste real links where url/reel is ''.
  studio: {
    tagline: 'Video edits and websites for brands that want to be remembered.',
    reel: '', // showreel link: YouTube / Google Drive / .mp4
    services: [
      { key: 'Video', title: 'Video Editing', blurb: 'Scroll-stopping reels, product films and promos, cut to the beat and graded to feel premium.',
        items: ['Short-form reels & ads', 'Product & promo films', 'AI-assisted scenes & voiceover', 'Motion graphics & titles', 'Colour grading & LUTs'],
        tools: ['Premiere Pro', 'After Effects', 'AEJuice', 'CapCut', 'Google Veo / Flow'] },
      { key: 'Web', title: 'Website Building', blurb: 'Fast, good-looking websites with motion and 3D where it helps, from landing pages to full storefronts.',
        items: ['Brand & portfolio sites', 'E-commerce storefronts', 'Landing pages', '3D & motion web experiences', 'AI chat assistants'],
        tools: ['HTML · CSS · JS', 'Three.js · GSAP', 'Django', 'Firebase', 'Figma AI'] }
    ],
    sites: [
      { name: 'Nxvora', url: 'https://nxvora.in', img: 'assets/work/nxvora.jpg', video: 'assets/work/nxvora.mp4', kind: 'Agency website', year: '2026',
        note: 'AI-first social media agency. Editorial type, flowing line art, clear services and process.', tags: ['Brand identity', 'Website', 'Content'] },
      { name: 'Bold Bloom', url: 'https://boldbloom.in', img: 'assets/work/boldbloom.jpg', video: 'assets/work/boldbloom.mp4', kind: 'E-commerce', year: '2026',
        note: 'Beauty brand storefront. Warm palette, serif display type, shop, ritual and order tracking.', tags: ['Redesign', 'E-commerce UI', 'Campaign creatives'] },
      { name: 'Kettlefold', url: 'samples/kettlefold/', cta: 'View sample', img: 'assets/work/kettlefold.jpg', video: 'assets/work/kettlefold.mp4', kind: 'Shop concept', year: '2026',
        note: 'Sample site for a made-up tea brand. A 3D pop-up book turns its pages as you scroll, with paper tabs to pull and sound for every page.', tags: ['Concept', '3D paper', 'Interactive'] },
      { name: 'Ondelle', url: 'samples/ondelle/', cta: 'View sample', img: 'assets/work/ondelle.jpg', video: 'assets/work/ondelle.mp4', kind: 'Marketing studio concept', year: '2026',
        note: 'Sample site for a made-up marketing studio. A slow rose glow, large elegant type, and work panels that slide open one at a time.', tags: ['Concept', 'Editorial', 'Motion'] },
      { name: 'Norrvale', url: 'samples/norrvale/', cta: 'View sample', img: 'assets/work/norrvale.jpg', video: 'assets/work/norrvale.mp4', kind: 'Real estate concept', year: '2026',
        note: 'Sample site for a made-up property developer. A 3D city that grows, changes light and turns to night as you scroll.', tags: ['Concept', '3D website', 'Real estate'] },
      { name: 'Ferrin', url: 'samples/ferrin/', cta: 'View sample', img: 'assets/work/ferrin.jpg', video: 'assets/work/ferrin.mp4', kind: 'Product concept', year: '2026',
        note: 'Sample site for a made-up watch brand. The watch tells your real time, comes apart as you scroll and changes the page colour.', tags: ['Concept', '3D product', 'Scroll story'] },
      { name: 'Tidewell', url: 'samples/tidewell/', cta: 'View sample', img: 'assets/work/tidewell.jpg', video: 'assets/work/tidewell.mp4', kind: 'Travel concept', year: '2026',
        note: 'Sample site for a made-up dive lodge. Scrolling takes you under the sea, past a reef, a fish school, mantas and glowing jellyfish.', tags: ['Concept', '3D world', 'Travel'] },
      { name: 'Wildermay', url: 'samples/wildermay/', cta: 'View sample', img: 'assets/work/wildermay.jpg', video: 'assets/work/wildermay.mp4', kind: 'Shop concept', year: '2026',
        note: 'Sample site for a made-up florist. Flowers open as you scroll, and visitors can tie their own bunch in 3D.', tags: ['Concept', '3D flowers', 'Interactive'] },
      { name: 'Pinkloud', url: 'samples/pinkloud/', cta: 'View sample', img: 'assets/work/pinkloud.jpg', video: 'assets/work/pinkloud.mp4', kind: 'Social studio concept', year: '2026',
        note: 'Sample site for a made-up social media studio. Hundreds of posts form a globe, a tunnel, a chart and a heart.', tags: ['Concept', '3D website', 'Social media'] },
      { name: 'Leasing One Window', url: '', img: '', kind: 'Real estate', year: 'In progress',
        note: 'Commercial leasing site for Mohali with ONE, an AI advisor concept for property enquiries.', tags: ['Website', 'AI assistant concept'] }
    ],
    videos: [
      { title: 'Diwali Buy 2 Get 1', client: 'Bold Bloom', kind: 'Campaign promo', url: '' },
      { title: 'Product film', client: 'Bold Bloom', kind: 'Product video', url: '' },
      { title: 'Property reel', client: 'Real estate', kind: 'Social reel', url: '' },
      { title: 'Brand reel', client: 'Nxvora', kind: 'AI-assisted reel', url: '' },
      { title: 'Promo edit', client: 'Food & beverage', kind: 'Short-form ad', url: '' }
    ],
    process: [
      ['Brief', 'One call to lock the goal, the audience and the deadline.'],
      ['Concept', 'Moodboard, script or wireframe before anything is built.'],
      ['Make', 'Edit or build with check-ins along the way, not surprises.'],
      ['Launch', 'Final files or a live site, plus a handover you understand.']
    ]
  }
};
