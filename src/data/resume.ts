export const resumeData = {
  name: "David Lieman",
  title: "Computer Science and Math Student",
  contact: {
    email: "dlieman@terpmail.umd.edu",
    phone: "+1 410-564-7599",
    linkedin: "www.linkedin.com/in/david-lieman",
    location: "College Park, Maryland"
  },
  summary: "",
  skills: {
    languages: ["C++", "Java", "Python", "MATLAB", "SQL", "x86-64 assembly", "C", "JavaScript"],
    libraries: ["Pandas", "NumPy", "Prisma"],
    tools: ["Git", "Linux"],
    concepts: ["Software Development", "Concurrency", "Problem-solving", "Debugging", "Communication"]
  },
  experience: [
    {
      company: "Bridgewater Associates",
      logo: "/logos/bridgewater.png",
      title: "Investment Associate Intern",
      period: "Summer 2026",
      highlights: [
        "Worked with the Core AI and Rates teams, the rest is subject to non-disclosure"
      ]
    },
    {
      company: "Arenova Capital",
      logo: "/logos/arenova.svg",
      title: "Summer Analyst",
      period: "June 2025 - Aug. 2025",
      highlights: [
        "Created a data-science based game for hiring to test web scraping and data analysis",
        "Implemented an internal system for market analysis using a prize-collecting Steiner tree",
        "Produced graphics used in investor decks and implemented a scraping system using Selenium"
      ]
    },
    {
      company: "RKF Engineering Solutions",
      logo: "/logos/rkf.png",
      title: "Software Developer Intern",
      period: "May 2024 - Aug. 2024",
      highlights: [
        "Created signal loss mapping contours, significantly improving spatial analysis of RF propagation",
        "Leveraged NumPy for advanced data analysis, visualization, and interpretation of signal attenuation patterns",
        "Developed a custom C++ application to generate precise radio loss grids, optimizing RF propagation modeling"
      ]
    },
    {
      company: "Atlas Fellowship",
      logo: "/logos/atlas.svg",
      title: "Atlas Fellow",
      period: "June 2023",
      highlights: [
        "Selected as one of 100 Atlas Fellows from over 13,000 applicants to receive a $10,000 scholarship",
        "Studied AI risk, decision theory, Bayes Theorem, prediction markets, and other subjects",
        "Developed startup ideas, such as an automated phone call based vaccine reminder system in Burkina Faso"
      ]
    }
  ],
  education: [
    {
      school: "University of Maryland",
      logo: "/logos/umd.svg",
      degree: "Bachelor of Science in Computer Science and Math",
      location: "College Park, MD",
      period: "Expected Dec 2026",
      gpa: "3.43",
      highlights: [
        "Relevant Coursework: Linear Algebra, Multivariable Calculus, Probability Theory, Discrete Mathematics, Real Analysis, Number Theory, Computer Systems, Data Science, Programming Languages, Algorithms, Numerical Analysis, Advanced Data Structures",
        "Activities: Club Fencing, Ballroom at Maryland, Terrapin Trail Club, Math Club"
      ]
    },
    {
      school: "Technical University of Denmark",
      logo: "/logos/dtu.svg",
      degree: "Exchange Student",
      location: "Lyngby, Denmark",
      period: "Fall 2025",
      highlights: [
        "Courses: Deep Learning, Artificial Intelligence and Human Cognition, Cryptography, Algorithms II"
      ]
    }
  ],
  projects: [
    {
      name: "alphaHunt",
      kind: "LLM Equity-Research Platform",
      highlights: [
        "Designed an LLM pipeline that read 350,000 filings throughout time to find crashed stocks worth buying",
        "Built a bitemporal research database to validate a \"buy-the-dip\" signal: Sharpe 1.49, 69.6% of trades beat SPY"
      ],
      tech: ["Python", "DuckDB", "SQL", "Pandas", "Azure", "Docker", "tmux", "rclone", "Next.js", "React", "TypeScript"]
    },
    {
      name: "MMOthello",
      kind: "Multiplayer Game",
      link: "https://github.com/David3748/MMOthello",
      highlights: ["Persistent massively multiplayer Othello on a shared 1000×1000 grid"],
      tech: ["Go", "TypeScript", "WebSockets", "Vite", "Canvas 2D"]
    },
    {
      name: "&Goliath",
      kind: "Personal Website",
      link: "https://github.com/David3748/AndGoliath",
      highlights: ["Punny personal website"],
      tech: ["Next.js", "React", "Tailwind CSS", "Framer Motion", "TypeScript"]
    },
    {
      name: "Are We Judgemental",
      kind: "Data Analysis",
      link: "https://david3748.github.io/Are-We-Judgemental-Website/",
      highlights: ["Conducted an analysis comparing the responses of UMD CS students and Redditors to AITA questions"],
      tech: ["Python", "pandas", "SciPy", "NumPy", "Jupyter Notebooks", "praw", "Reddit API"]
    },
    {
      name: "Transit Topography",
      kind: "Web Application",
      link: "https://david3748.github.io/Transit-Topography/",
      highlights: ["Created an isochrone map of transit times to visualize temporal distances from anywhere in a city"],
      tech: ["JavaScript", "Leaflet.js", "Overpass API", "LocationIQ API", "HTML", "Tailwind CSS"]
    }
  ] as { name: string; kind: string; link?: string; highlights: string[]; tech: string[] }[],
  achievements: [
    "Winner of OPTIC DC Forecasting Tournament",
    "International Economics Olympiad Gold Medalist (2021)"
  ]
};