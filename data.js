// CommUnity — Sample Data & Local Cache

const STORAGE_KEY = "community_platform_state_v4";

const CATEGORIES = [
  "Roads and infrastructure",
  "Sanitation and waste management",
  "Water supply",
  "Electricity and public utilities",
  "Environmental concerns",
  "Public safety",
  "Transportation",
  "Education",
  "Other"
];

const STATUSES = [
  "Reported",
  "Under Verification",
  "Open for Collaboration",
  "In Progress",
  "Resolved",
  "Resolution Verified"
];

const CATEGORY_IMAGES = {
  "Roads and infrastructure": "assets/stock-roads.webp",
  "Sanitation and waste management": "assets/stock-sanitation.webp",
  "Water supply": "assets/stock-water.webp",
  "Electricity and public utilities": "assets/stock-electricity.webp",
  "Environmental concerns": "assets/stock-environment.webp",
  "Public safety": "assets/stock-public-safety.webp",
  "Transportation": "assets/stock-transportation.webp",
  "Education": "assets/stock-education.webp",
  "Other": "assets/other-generic.svg"
};
window.CATEGORY_IMAGES = CATEGORY_IMAGES;

// Client-side content moderation list (demonstration only)
const DEFAULT_BLOCKED_WORDS = [
  "fuck",
  "fucking",
  "shit",
  "bitch",
  "asshole",
  "bastard",
  "dick",
  "cunt",
  "slut",
  "whore",
  "crap",
  "bullshit",
  "wtf",
  "stfu",
  "idiot",
  "moron",
  "stupid",
  "loser",
  "dumbass",
  "jackass",
  "chutiya",
  "madarchod",
  "bhenchod",
  "bc",
  "mc",
  "gaandu",
  "harami",
  "kamina",
  "kutta",
  "spam",
  "scam",
  "fraud",
  "abuse",
  "hate",
  "kill",
  "die"
];

const ROLE_META = {
  citizen: {
    label: "Citizen",
    iconKey: "user",
    badgeClass: "badge-teal",
    tagline: "Report local issues, support priorities, and verify fixes"
  },
  student: {
    label: "Student",
    iconKey: "student",
    badgeClass: "badge-indigo",
    tagline: "Apply academic skills to real civic challenges"
  },
  university: {
    label: "University",
    iconKey: "university",
    badgeClass: "badge-amber",
    tagline: "Coordinate student teams and campus-led civic initiatives"
  },
  industry: {
    label: "Industry",
    iconKey: "industry",
    badgeClass: "badge-sky",
    tagline: "Provide engineering expertise, machinery, and CSR support"
  },
  government: {
    label: "Government",
    iconKey: "government",
    badgeClass: "badge-emerald",
    tagline: "Acknowledge ward complaints and update resolution progress"
  },
  admin: {
    label: "Admin",
    iconKey: "admin",
    badgeClass: "badge-danger",
    tagline: "Moderate content, recover deleted items, and manage filters"
  }
};

// Simple category matching for student field recommendations (prototype simulation)
const STUDENT_FIELD_MAP = {
  "Civil Engineering": ["Roads and infrastructure", "Water supply", "Sanitation and waste management"],
  "Environmental Science": ["Environmental concerns", "Sanitation and waste management", "Water supply"],
  "Electrical Engineering": ["Electricity and public utilities", "Public safety", "Transportation"],
  "Urban Planning": ["Transportation", "Public safety", "Roads and infrastructure"],
  "Computer Science": ["Education", "Public safety", "Transportation"]
};

function getInitialData() {
  return {
    currentUserId: null,
    blockedWords: [...DEFAULT_BLOCKED_WORDS],
    trash: {
      problems: [],
      initiatives: [],
      petitions: [],
      fundingCampaigns: []
    },
    users: [
      {
        id: "u-citizen",
        name: "Ananya Sharma",
        email: "ananya.citizen@community.demo",
        role: "citizen",
        detail: "Koramangala Ward 151, Bengaluru",
        field: null
      },
      {
        id: "u-student",
        name: "Arjun Nair",
        email: "arjun.student@community.demo",
        role: "student",
        detail: "Civil Engineering (3rd Year) • Metro Tech University",
        field: "Civil Engineering"
      },
      {
        id: "u-university",
        name: "Metro Tech University",
        email: "civiccell@metrotech.demo",
        role: "university",
        detail: "Center for Civic Innovation • 4 Departments Active",
        field: null
      },
      {
        id: "u-industry",
        name: "Apex Infra & Solar Solutions",
        email: "csr@apexinfra.demo",
        role: "industry",
        detail: "Civil Machinery, Smart Lighting & CSR",
        field: null
      },
      {
        id: "u-gov",
        name: "Ward 151 Municipal Office",
        email: "ward151@municipality.demo",
        role: "government",
        detail: "South Zone Civic Operations",
        field: null
      },
      {
        id: "u-admin",
        name: "Platform Admin",
        email: "admin@community.demo",
        role: "admin",
        detail: "Content Moderation & Platform Management",
        field: null
      }
    ],
    problems: [
      {
        id: "p-101",
        title: "Deep Crater Pothole Outside Indiranagar Metro Pillar 42",
        description:
          "Heavy monsoon runoff has eroded the asphalt layer into a 4-foot wide pothole right before the bus bay. Two-wheelers frequently skid during evening peak hours.",
        category: "Roads and infrastructure",
        location: "Indiranagar 100ft Road, Bengaluru",
        lat: "12.9784",
        lng: "77.6408",
        geoMode: "demo",
        image: "assets/stock-roads.webp",
        reporterId: "u-citizen",
        reporterName: "Ananya Sharma",
        reporterType: "Citizen",
        createdAt: "2026-12-06T09:30:00+05:30",
        status: "In Progress",
        acknowledgedByGov: true,
        needsIndustry: true,
        supporters: ["u-citizen", "u-student", "u-industry"],
        comments: [
          {
            id: "c-1",
            authorName: "Ward 151 Municipal Office",
            authorRole: "government",
            text: "Acknowledged. Cold-mix patching crew scheduled for night window; drainage grading also under inspection.",
            createdAt: "2026-12-06T14:15:00+05:30"
          },
          {
            id: "c-2",
            authorName: "Arjun Nair",
            authorRole: "student",
            text: "Our Civil Engineering lab team can survey the sub-base moisture level before resurfacing.",
            createdAt: "2026-12-07T10:05:00+05:30"
          }
        ]
      },
      {
        id: "p-102",
        title: "Overflowing Community Garbage Bins Near Market Cross",
        description:
          "Three twin-bin waste stations have not been cleared for 4 days, causing organic waste spillover onto the pedestrian footpath and attracting stray animals.",
        category: "Sanitation and waste management",
        location: "Jayanagar 4th Block Market, Bengaluru",
        lat: "12.9299",
        lng: "77.5838",
        geoMode: "demo",
        image: "assets/stock-sanitation.webp",
        reporterId: "u-citizen",
        reporterName: "Ananya Sharma",
        reporterType: "Citizen",
        createdAt: "2026-12-07T08:15:00+05:30",
        status: "Reported",
        acknowledgedByGov: false,
        needsIndustry: false,
        supporters: ["u-citizen", "u-university"],
        comments: [
          {
            id: "c-3",
            authorName: "Metro Tech University",
            authorRole: "university",
            text: "NSS student volunteers are ready to run a segregation awareness drive once bins are cleared.",
            createdAt: "2026-12-07T16:40:00+05:30"
          }
        ]
      },
      {
        id: "p-103",
        title: "Continuous Potable Water Main Leakage at 8th Main Junction",
        description:
          "A fractured underground distribution valve has been leaking clean drinking water onto the street for 36 hours, reducing pressure in nearby apartments.",
        category: "Water supply",
        location: "Malleshwaram 8th Main, Bengaluru",
        lat: "13.0031",
        lng: "77.5643",
        geoMode: "demo",
        image: "assets/stock-water.webp",
        reporterId: "u-citizen",
        reporterName: "Ananya Sharma",
        reporterType: "Citizen",
        createdAt: "2026-12-05T18:20:00+05:30",
        status: "Under Verification",
        acknowledgedByGov: true,
        needsIndustry: true,
        supporters: ["u-citizen", "u-student"],
        comments: []
      },
      {
        id: "p-104",
        title: "14 Non-Functional Streetlights Along Girls Hostel Road",
        description:
          "A 600-meter stretch leading to the college hostel and bus stop has been completely dark for two weeks, creating severe safety concerns after 6:30 PM.",
        category: "Electricity and public utilities",
        location: "HSR Layout Sector 2, Bengaluru",
        lat: "12.9121",
        lng: "77.6446",
        geoMode: "demo",
        image: "assets/stock-electricity.webp",
        reporterId: "u-student",
        reporterName: "Arjun Nair",
        reporterType: "Student",
        createdAt: "2026-12-04T20:10:00+05:30",
        status: "Open for Collaboration",
        acknowledgedByGov: true,
        needsIndustry: true,
        supporters: ["u-student", "u-citizen", "u-university", "u-industry"],
        comments: [
          {
            id: "c-4",
            authorName: "Apex Infra & Solar Solutions",
            authorRole: "industry",
            text: "We can donate 12 smart solar LED fixtures and provide a bucket truck for installation.",
            createdAt: "2026-12-05T11:30:00+05:30"
          }
        ]
      },
      {
        id: "p-105",
        title: "Blocked Stormwater Drain Causing Knee-Deep Waterlogging",
        description:
          "Plastic debris and silt have choked the culvert near the underpass. Even moderate 20-minute rain floods the entire service lane.",
        category: "Sanitation and waste management",
        location: "Koramangala 4th Block, Bengaluru",
        lat: "12.9352",
        lng: "77.6245",
        geoMode: "demo",
        image: "assets/stock-sanitation.webp",
        reporterId: "u-citizen",
        reporterName: "Ananya Sharma",
        reporterType: "Citizen",
        createdAt: "2026-12-03T11:00:00+05:30",
        status: "Open for Collaboration",
        acknowledgedByGov: true,
        needsIndustry: true,
        supporters: ["u-citizen", "u-student", "u-gov"],
        comments: []
      },
      {
        id: "p-106",
        title: "Missing Zebra Crossing & Signal Timer Near Primary School",
        description:
          "Faded road markings and a broken pedestrian signal force school children to cross fast-moving traffic without a safe gap.",
        category: "Public safety",
        location: "Basavanagudi DVG Road, Bengaluru",
        lat: "12.9406",
        lng: "77.5738",
        geoMode: "demo",
        image: "assets/stock-public-safety.webp",
        reporterId: "u-citizen",
        reporterName: "Ananya Sharma",
        reporterType: "Citizen",
        createdAt: "2026-12-02T08:45:00+05:30",
        status: "Resolved",
        acknowledgedByGov: true,
        needsIndustry: false,
        supporters: ["u-citizen", "u-university"],
        comments: [
          {
            id: "c-5",
            authorName: "Ward 151 Municipal Office",
            authorRole: "government",
            text: "Thermoplastic zebra crossing painted and pedestrian countdown timer restored. Awaiting citizen verification.",
            createdAt: "2026-12-07T09:00:00+05:30"
          }
        ]
      },
      {
        id: "p-107",
        title: "Algal Bloom & Sewage Inlet Contamination in Bellandur East",
        description:
          "Untreated greywater entering the feeder channel has caused foul odor and dense weed growth along the walking track.",
        category: "Environmental concerns",
        location: "Bellandur Lake East Bund, Bengaluru",
        lat: "12.9365",
        lng: "77.6741",
        geoMode: "demo",
        image: "assets/stock-environment.webp",
        reporterId: "u-university",
        reporterName: "Metro Tech University",
        reporterType: "University",
        createdAt: "2026-12-01T15:30:00+05:30",
        status: "Open for Collaboration",
        acknowledgedByGov: true,
        needsIndustry: true,
        supporters: ["u-university", "u-student", "u-citizen", "u-industry"],
        comments: []
      },
      {
        id: "p-108",
        title: "Dilapidated Bus Shelter Without Seating or Route Display",
        description:
          "Commuters and senior citizens wait in direct sun and rain because the bus shelter roof sheets were blown off last month.",
        category: "Transportation",
        location: "Hebbal Ring Road Stop, Bengaluru",
        lat: "13.0358",
        lng: "77.5970",
        geoMode: "demo",
        image: "assets/stock-transportation.webp",
        reporterId: "u-citizen",
        reporterName: "Ananya Sharma",
        reporterType: "Citizen",
        createdAt: "2026-11-30T12:15:00+05:30",
        status: "Reported",
        acknowledgedByGov: false,
        needsIndustry: true,
        supporters: ["u-citizen"],
        comments: []
      },
      {
        id: "p-109",
        title: "Government Primary School Roof Leak & Damp Classrooms",
        description:
          "Two classrooms in the municipal primary school suffer from ceiling seepage, damaging benches and forcing classes to merge.",
        category: "Education",
        location: "Ulsoor Ward 90 School, Bengaluru",
        lat: "12.9817",
        lng: "77.6286",
        geoMode: "demo",
        image: "assets/stock-education.webp",
        reporterId: "u-university",
        reporterName: "Metro Tech University",
        reporterType: "University",
        createdAt: "2026-11-26T10:00:00+05:30",
        status: "Resolution Verified",
        acknowledgedByGov: true,
        needsIndustry: true,
        supporters: ["u-university", "u-student", "u-citizen", "u-industry"],
        comments: []
      },
      {
        id: "p-110",
        title: "Broken Perimeter Fence & Unlit Walking Track in Neighborhood Park",
        description:
          "Two sections of the park grille have collapsed, allowing stray cattle inside and making morning/evening walks unsafe for elders.",
        category: "Other",
        location: "JP Nagar 6th Phase Park, Bengaluru",
        lat: "12.9012",
        lng: "77.5855",
        geoMode: "demo",
        image: "assets/other-generic.svg",
        reporterId: "u-citizen",
        reporterName: "Ananya Sharma",
        reporterType: "Citizen",
        createdAt: "2026-12-07T07:20:00+05:30",
        status: "Under Verification",
        acknowledgedByGov: true,
        needsIndustry: false,
        supporters: ["u-citizen", "u-student"],
        comments: []
      }
    ],
    initiatives: [
      {
        id: "i-1",
        title: "Solar Smart-Lighting Corridor for Hostel Road",
        problemId: "p-104",
        category: "Electricity and public utilities",
        leadOrg: "Metro Tech University + Apex Infra",
        description:
          "Joint student-industry deployment of 12 off-grid solar LED poles with motion dimming along HSR Sector 2 Hostel Road.",
        volunteers: ["u-student", "u-citizen"],
        industryPledges: ["Apex Infra & Solar Solutions: 12 LED units & bucket truck"],
        proposals: [
          {
            author: "Arjun Nair (Student)",
            text: "Use 4m galvanized poles with 45-degree tilt brackets to maximize winter solar yield."
          }
        ],
        status: "Active"
      },
      {
        id: "i-2",
        title: "Koramangala Stormwater Silt-Trap & Sensor Pilot",
        problemId: "p-105",
        category: "Sanitation and waste management",
        leadOrg: "Metro Tech Civil Dept.",
        description:
          "Designing removable stainless-steel silt baskets for 8 roadside storm drains to prevent monsoon blockages.",
        volunteers: ["u-student"],
        industryPledges: [],
        proposals: [
          {
            author: "Metro Tech University",
            text: "Civil & Mechanical students fabricating 8 modular mesh traps for Ward 151 trial."
          }
        ],
        status: "Recruiting"
      },
      {
        id: "i-3",
        title: "Bellandur Feeder Water Quality Mapping",
        problemId: "p-107",
        category: "Environmental concerns",
        leadOrg: "Metro Tech Environmental Lab",
        description:
          "Weekly dissolved oxygen and turbidity sampling by undergraduate volunteers to pinpoint untreated inlet sources.",
        volunteers: ["u-university", "u-student"],
        industryPledges: ["Apex Infra & Solar Solutions: Portable water testing kits"],
        proposals: [],
        status: "Active"
      }
    ],
    petitions: [
      {
        id: "pet-1",
        title: "Mandate 48-Hour Pothole Repair SLA on Arterial Metro Corridors",
        problemId: "p-101",
        creatorName: "Ananya Sharma",
        targetAuthority: "Municipal Roads & Traffic Division",
        description:
          "We urge the municipal engineering department to enforce a strict 48-hour emergency repair SLA for arterial potholes near metro stations and bus bays.",
        goal: 500,
        signatures: ["u-citizen", "u-student", "u-university"],
        createdAt: "2026-12-06T12:00:00+05:30"
      },
      {
        id: "pet-2",
        title: "Install Safe Pedestrian Signals & Speed Tables Outside All Ward Schools",
        problemId: "p-106",
        creatorName: "Ananya Sharma",
        targetAuthority: "Traffic Police & Ward 151 Office",
        description:
          "Following the DVG Road success, extend thermoplastic zebra crossings and countdown timers to all 11 primary schools in the zone.",
        goal: 300,
        signatures: ["u-citizen", "u-university"],
        createdAt: "2026-12-04T09:30:00+05:30"
      }
    ],
    fundingCampaigns: [
      {
        id: "f-1",
        title: "Materials Fund: 8 Modular Drain Silt-Traps (Koramangala)",
        problemId: "p-105",
        organizer: "Metro Tech Civic Cell",
        targetAmount: 45000,
        raisedAmount: 29500,
        contributions: [
          { donor: "Apex Infra CSR (Simulated)", amount: 15000, date: "2026-12-05" },
          { donor: "Residents Welfare Assoc. (Simulated)", amount: 10000, date: "2026-12-06" },
          { donor: "Ananya Sharma (Simulated)", userId: "u-citizen", amount: 4500, date: "2026-12-07" }
        ]
      },
      {
        id: "f-2",
        title: "Reflective Safety Bollards & Solar Blinkers for Hostel Road",
        problemId: "p-104",
        organizer: "HSR Student Volunteer Collective",
        targetAmount: 30000,
        raisedAmount: 18500,
        contributions: [
          { donor: "Alumni Civic Fund (Simulated)", amount: 12000, date: "2026-12-04" },
          { donor: "Arjun Nair (Simulated)", userId: "u-student", amount: 6500, date: "2026-12-06" }
        ]
      }
    ],
    eLetters: [],
    notifications: [
      {
        id: "n-1",
        scope: "general",
        text: "Ward 151 Municipal Office marked 'Missing Zebra Crossing & Signal Timer Near Primary School' as Resolved.",
        time: "2 hours ago",
        readBy: []
      },
      {
        id: "n-2",
        scope: "general",
        text: "Apex Infra & Solar Solutions pledged 12 smart solar LED fixtures for HSR Layout Hostel Road.",
        time: "Yesterday",
        readBy: []
      },
      {
        id: "n-3",
        scope: "general",
        text: "Metro Tech University opened a new student-led stormwater initiative in Koramangala.",
        time: "2 days ago",
        readBy: ["u-citizen"]
      },
      {
        id: "n-4",
        scope: "admin",
        text: "Audit: Demo dataset initialized with 10 civic reports, 3 initiatives, 2 petitions, and 6 stakeholder accounts.",
        time: "System init",
        readBy: []
      }
    ]
  };
}

const StorageService = {
  load() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (!raw) {
        const fresh = getInitialData();
        this.save(fresh);
        return fresh;
      }
      const loaded = JSON.parse(raw);
      // Normalize fields added in newer CommUnity versions.
      loaded.eLetters = Array.isArray(loaded.eLetters) ? loaded.eLetters : [];
      loaded.notifications = Array.isArray(loaded.notifications) ? loaded.notifications : [];
      loaded.notifications.forEach((item) => {
        if (!Array.isArray(item.readBy)) item.readBy = [];
        if (!Array.isArray(item.clearedBy)) item.clearedBy = [];
      });
      // Older prototype versions stored passwords in LocalStorage. Remove them.
      if (Array.isArray(loaded.users)) {
        loaded.users = loaded.users.map(({ password, ...safeUser }) => safeUser);
      }
      return loaded;
    } catch (err) {
      console.error("Failed to load local cache:", err);
      return getInitialData();
    }
  },
  save(state) {
    try {
      const safeState = JSON.parse(JSON.stringify(state));
      if (Array.isArray(safeState.users)) {
        safeState.users = safeState.users.map(({ password, ...safeUser }) => safeUser);
      }
      localStorage.setItem(STORAGE_KEY, JSON.stringify(safeState));
    } catch (err) {
      console.error("Failed to save local cache:", err);
    }
  },
  reset() {
    const fresh = getInitialData();
    this.save(fresh);
    return fresh;
  }
};
