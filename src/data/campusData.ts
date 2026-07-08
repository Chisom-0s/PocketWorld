// ============================================================================
// COOU Uli Campus Data — Offline Knowledge Base
// Chukwuemeka Odumegwu Ojukwu University, Uli Campus, Ihiala LGA, Anambra State
// ============================================================================

// ---------------------------------------------------------------------------
// Campus Location Types
// ---------------------------------------------------------------------------
export interface CampusLocation {
  id: string;
  name: string;
  lat: number;
  lng: number;
  category: CampusCategory;
  description: string;
  openingHours: string;
  notes: string;
  icon: string; // emoji for marker label
  landmarks: string[]; // nearby landmarks for orientation
}

export type CampusCategory =
  | 'Academic'
  | 'Administration'
  | 'Services'
  | 'Social'
  | 'Transit'
  | 'Security';

export interface CampusRoute {
  id: string;
  name: string;
  from: string; // location id
  to: string;   // location id
  description: string;
  distance: string;
  duration: string;
  waypoints: [number, number][]; // [lat, lng] pairs
  directions: string[];
}

export interface GuidedTourStop {
  locationId: string;
  title: string;
  narrative: string;
  tip: string;
}

export interface OfflineQA {
  keywords: string[];
  question: string;
  answer: string;
}

// ---------------------------------------------------------------------------
// Map Configuration
// ---------------------------------------------------------------------------
export const CAMPUS_CENTER: [number, number] = [5.7920, 6.8340];
export const CAMPUS_ZOOM = 15;
export const TRACAS_PARK_COORDS: [number, number] = [6.1450, 6.7867];

// Category colors for markers
export const CATEGORY_COLORS: Record<CampusCategory, string> = {
  Academic: '#3B82F6',       // blue
  Administration: '#8B5CF6', // violet
  Services: '#10B981',      // emerald
  Social: '#F59E0B',        // amber
  Transit: '#A855F7',       // purple
  Security: '#EF4444',      // red
};

// ---------------------------------------------------------------------------
// 14 Preloaded Campus Locations + Onitsha Tracas Park
// ---------------------------------------------------------------------------
export const CAMPUS_LOCATIONS: CampusLocation[] = [
  {
    id: 'tracas-park',
    name: 'Onitsha Tracas Motor Park',
    lat: 6.1450,
    lng: 6.7867,
    category: 'Transit',
    description: 'Major inter-city motor park in Onitsha. Most students arriving from outside Anambra State start their journey here. Buses and minivans to Uli/Ihiala depart regularly.',
    openingHours: '5:00 AM – 8:00 PM daily',
    notes: 'Ask for buses going to Uli or Ihiala. Journey takes about 1.5–2 hours depending on traffic.',
    icon: '🚌',
    landmarks: ['Upper Iweka Road', 'Onitsha Main Market nearby']
  },
  {
    id: 'main-gate',
    name: 'COOU Main Gate',
    lat: 5.7935,
    lng: 6.8330,
    category: 'Security',
    description: 'The main entrance to COOU Uli Campus. All visitors and students enter through here. Security checkpoint with ID verification.',
    openingHours: '24/7 (security always present)',
    notes: 'Show your admission letter or student ID at the gate. Okada (motorcycle taxis) drop off here.',
    icon: '🚪',
    landmarks: ['Uli-Ihiala Road', 'Campus perimeter fence']
  },
  {
    id: 'admin-building',
    name: 'Administrative Building',
    lat: 5.7925,
    lng: 6.8345,
    category: 'Administration',
    description: 'Houses the Vice-Chancellor\'s office, Registrar, Bursary, and all central administrative departments. Essential for admission processing, fee payments, and official documents.',
    openingHours: 'Mon–Fri: 8:00 AM – 4:00 PM',
    notes: 'Bring all original documents for clearance. Go early to avoid long queues.',
    icon: '🏛️',
    landmarks: ['Near the Main Gate', 'Flagpole area']
  },
  {
    id: 'faculty-science',
    name: 'Faculty of Science',
    lat: 5.7910,
    lng: 6.8355,
    category: 'Academic',
    description: 'Home to departments including Computer Science, Mathematics, Physics, Chemistry, Biology, and Microbiology. Main lecture theatres and laboratories are located here.',
    openingHours: 'Mon–Fri: 8:00 AM – 6:00 PM, Sat: 8:00 AM – 1:00 PM',
    notes: 'Computer Science department is on the second floor. Labs require sign-in.',
    icon: '🔬',
    landmarks: ['Adjacent to Faculty of Engineering', 'Near the Library']
  },
  {
    id: 'faculty-engineering',
    name: 'Faculty of Engineering',
    lat: 5.7905,
    lng: 6.8340,
    category: 'Academic',
    description: 'Engineering faculty with departments including Electrical/Electronics, Mechanical, Civil, and Chemical Engineering. Includes workshops and design studios.',
    openingHours: 'Mon–Fri: 8:00 AM – 6:00 PM',
    notes: 'Workshop access requires safety gear. Design studio is open late during project season.',
    icon: '⚙️',
    landmarks: ['Next to Faculty of Science', 'Near the ICT Centre']
  },
  {
    id: 'library',
    name: 'University Library',
    lat: 5.7918,
    lng: 6.8365,
    category: 'Academic',
    description: 'Main study and research center. Houses textbooks, journals, past questions, and digital resources. Quiet study areas and group discussion rooms available.',
    openingHours: 'Mon–Fri: 8:00 AM – 8:00 PM, Sat: 9:00 AM – 4:00 PM',
    notes: 'Library card required for borrowing. Free Wi-Fi available when generator is on.',
    icon: '📚',
    landmarks: ['Central campus location', 'Near Faculty of Science']
  },
  {
    id: 'ict-centre',
    name: 'ICT Centre',
    lat: 5.7908,
    lng: 6.8330,
    category: 'Services',
    description: 'Information and Communications Technology centre. Provides computer lab access, internet services, online course registration support, and result checking.',
    openingHours: 'Mon–Fri: 8:00 AM – 5:00 PM',
    notes: 'Course registration is done here. Bring your receipt for portal access.',
    icon: '💻',
    landmarks: ['Near Faculty of Engineering', 'Opposite the Lecture Halls']
  },
  {
    id: 'medical-centre',
    name: 'Medical Centre',
    lat: 5.7930,
    lng: 6.8360,
    category: 'Services',
    description: 'Provides emergency and routine healthcare services for students and staff. Basic first aid, consultations, pharmacy, and referral services available.',
    openingHours: 'Mon–Fri: 8:00 AM – 6:00 PM, Emergency: 24/7',
    notes: 'Bring your student ID and health insurance card. Emergency cases are attended to immediately.',
    icon: '🏥',
    landmarks: ['Near Administrative Building', 'Red cross sign visible from road']
  },
  {
    id: 'student-affairs',
    name: 'Student Affairs Unit',
    lat: 5.7928,
    lng: 6.8350,
    category: 'Administration',
    description: 'Handles student welfare, accommodation allocation, disciplinary matters, student organizations registration, and campus event coordination.',
    openingHours: 'Mon–Fri: 9:00 AM – 4:00 PM',
    notes: 'Hostel allocation forms are collected here. SUG office is nearby.',
    icon: '🎓',
    landmarks: ['Between Admin Building and Medical Centre']
  },
  {
    id: 'lecture-halls',
    name: 'Lecture Halls Complex',
    lat: 5.7912,
    lng: 6.8325,
    category: 'Academic',
    description: 'Main lecture hall complex with multiple auditoriums and classrooms. Hosts general studies (GST) courses, exams, and large faculty lectures.',
    openingHours: 'Mon–Sat: 7:00 AM – 8:00 PM',
    notes: 'Check notice boards for room assignments. Arrive early for popular GST classes.',
    icon: '🏫',
    landmarks: ['Central campus', 'Near ICT Centre']
  },
  {
    id: 'hostel-area',
    name: 'Hostel Areas',
    lat: 5.7940,
    lng: 6.8375,
    category: 'Social',
    description: 'Student residential area with male and female hostels. Includes common rooms, laundry areas, and reading rooms. Off-campus lodges are also available nearby.',
    openingHours: '24/7 (gate closes at 10:00 PM)',
    notes: 'Hostel allocation is first-come, first-served. Bring your own bedding and provisions.',
    icon: '🏠',
    landmarks: ['Eastern side of campus', 'Near the cafeterias']
  },
  {
    id: 'banking-atm',
    name: 'Banking / ATM Locations',
    lat: 5.7922,
    lng: 6.8315,
    category: 'Services',
    description: 'ATM machines and bank representatives available for financial transactions. Multiple banks including First Bank, UBA, and Access Bank have presence on or near campus.',
    openingHours: 'ATMs: 24/7, Bank offices: Mon–Fri 8:00 AM – 4:00 PM',
    notes: 'ATMs may run out of cash on weekends. Bring alternative payment or cash from town.',
    icon: '🏧',
    landmarks: ['Near the Main Gate', 'Along the campus commercial area']
  },
  {
    id: 'cafeterias',
    name: 'Cafeterias & Food Courts',
    lat: 5.7938,
    lng: 6.8368,
    category: 'Social',
    description: 'Multiple food vendors and cafeterias serving local Nigerian dishes. Options include rice, beans, yam, soup, and snacks. Affordable student pricing.',
    openingHours: 'Mon–Sat: 7:00 AM – 7:00 PM',
    notes: 'Mama Put (local food vendors) offer the cheapest meals. Water sachets available everywhere.',
    icon: '🍽️',
    landmarks: ['Near the Hostel Areas', 'Behind the Library']
  },
  {
    id: 'shuttle-stop',
    name: 'School Shuttle Stop',
    lat: 5.7932,
    lng: 6.8320,
    category: 'Transit',
    description: 'Pickup/drop-off point for campus shuttles and okada (motorcycle taxis). Connects the campus to Uli town, Ihiala, and major road junctions.',
    openingHours: '6:00 AM – 7:00 PM',
    notes: 'Shuttle fare is very affordable. Okada riders know all campus locations by name.',
    icon: '🚐',
    landmarks: ['Near the Main Gate and Banking area']
  },
  {
    id: 'security-post',
    name: 'Security Post',
    lat: 5.7937,
    lng: 6.8332,
    category: 'Security',
    description: 'Campus security office. Report emergencies, lost items, and security concerns here. Security personnel patrol the campus 24/7.',
    openingHours: '24/7',
    notes: 'Save the security post number on your phone. Report any suspicious activity immediately.',
    icon: '🛡️',
    landmarks: ['Near the Main Gate', 'Visible from the shuttle stop']
  }
];

// ---------------------------------------------------------------------------
// 5 Predefined Routes
// ---------------------------------------------------------------------------
export const CAMPUS_ROUTES: CampusRoute[] = [
  {
    id: 'route-tracas-to-gate',
    name: 'Onitsha Tracas Park → COOU Main Gate',
    from: 'tracas-park',
    to: 'main-gate',
    description: 'The journey every new student takes. From Onitsha\'s bustling Tracas Motor Park through Anambra\'s towns to COOU Uli Campus.',
    distance: '~65 km',
    duration: '1.5 – 2 hours by bus',
    waypoints: [
      [6.1450, 6.7867],  // Tracas Park, Onitsha
      [6.1100, 6.7850],  // Upper Iweka junction
      [6.0200, 6.7900],  // Nkpor / Ogidi area
      [5.9500, 6.8000],  // Nnewi outskirts
      [5.8800, 6.8100],  // Ozubulu area
      [5.8400, 6.8200],  // Ihiala approach
      [5.8100, 6.8280],  // Ihiala town
      [5.7935, 6.8330],  // COOU Main Gate
    ],
    directions: [
      'Board a bus or minivan at Tracas Motor Park heading to Uli/Ihiala',
      'The bus will pass through Nkpor and Ogidi towns',
      'Continue through Nnewi — a major commercial town',
      'Pass through Ozubulu junction',
      'Enter Ihiala Local Government Area',
      'Pass through Ihiala town center',
      'Alight at COOU Uli Main Gate — look for the university signboard',
      'Welcome to COOU Uli Campus!'
    ]
  },
  {
    id: 'route-gate-to-science',
    name: 'COOU Main Gate → Faculty of Science',
    from: 'main-gate',
    to: 'faculty-science',
    description: 'From the main entrance to the Faculty of Science complex. A short walk through the heart of campus.',
    distance: '~350 m',
    duration: '5–7 minutes walk',
    waypoints: [
      [5.7935, 6.8330],  // Main Gate
      [5.7930, 6.8335],  // Past security post
      [5.7925, 6.8345],  // Admin Building area
      [5.7918, 6.8350],  // Junction near Library
      [5.7910, 6.8355],  // Faculty of Science
    ],
    directions: [
      'Enter through the Main Gate and show your ID',
      'Walk straight past the Security Post on your right',
      'Continue past the Administrative Building on your right',
      'At the junction near the Library, bear right',
      'The Faculty of Science building is ahead — look for the science labs sign'
    ]
  },
  {
    id: 'route-gate-to-medical',
    name: 'COOU Main Gate → Medical Centre',
    from: 'main-gate',
    to: 'medical-centre',
    description: 'Quick route to the Medical Centre for health emergencies or routine check-ups.',
    distance: '~200 m',
    duration: '3–4 minutes walk',
    waypoints: [
      [5.7935, 6.8330],  // Main Gate
      [5.7932, 6.8340],  // Past Admin approach
      [5.7930, 6.8350],  // Student Affairs area
      [5.7930, 6.8360],  // Medical Centre
    ],
    directions: [
      'Enter through the Main Gate',
      'Walk straight and turn slightly right towards the Admin area',
      'Pass the Student Affairs Unit on your left',
      'The Medical Centre is ahead — look for the red cross sign'
    ]
  },
  {
    id: 'route-gate-to-library',
    name: 'COOU Main Gate → Library',
    from: 'main-gate',
    to: 'library',
    description: 'Route to the University Library — the main study and research hub.',
    distance: '~300 m',
    duration: '4–6 minutes walk',
    waypoints: [
      [5.7935, 6.8330],  // Main Gate
      [5.7930, 6.8338],  // Security Post area
      [5.7925, 6.8345],  // Admin Building
      [5.7920, 6.8355],  // Central junction
      [5.7918, 6.8365],  // Library
    ],
    directions: [
      'Enter through the Main Gate',
      'Walk past the Security Post and Admin Building',
      'Continue straight through the central campus road',
      'At the central junction, bear left',
      'The University Library is the large building ahead'
    ]
  },
  {
    id: 'route-gate-to-hostel',
    name: 'COOU Main Gate → Hostel Area',
    from: 'main-gate',
    to: 'hostel-area',
    description: 'Route to the student residential hostels on the eastern side of campus.',
    distance: '~450 m',
    duration: '6–8 minutes walk',
    waypoints: [
      [5.7935, 6.8330],  // Main Gate
      [5.7932, 6.8340],  // Admin approach
      [5.7930, 6.8355],  // Past Student Affairs
      [5.7935, 6.8365],  // Past Medical Centre area
      [5.7940, 6.8375],  // Hostel Area
    ],
    directions: [
      'Enter through the Main Gate',
      'Walk towards the Administrative Building',
      'Continue past the Student Affairs Unit and Medical Centre',
      'Follow the road curving right towards the eastern campus',
      'The Hostel Areas are ahead — male and female blocks are clearly labeled'
    ]
  }
];

// ---------------------------------------------------------------------------
// Guided Tour Steps — "Guide Me Around Campus" (New Student Mode)
// ---------------------------------------------------------------------------
export const GUIDED_TOUR_STOPS: GuidedTourStop[] = [
  {
    locationId: 'main-gate',
    title: 'Welcome to COOU Uli! 🎉',
    narrative: 'You\'ve arrived at the Main Gate of Chukwuemeka Odumegwu Ojukwu University, Uli Campus. This is where every student\'s journey begins. Show your admission letter to the security personnel to enter.',
    tip: 'Save the security post phone number on your phone. It\'s your first contact for any campus emergency.'
  },
  {
    locationId: 'admin-building',
    title: 'First Stop: Administrative Building 🏛️',
    narrative: 'Head to the Admin Building first — this is where you complete your admission clearance, pay school fees, and collect your student ID. The Registrar and Bursary departments are here.',
    tip: 'Go early (before 8 AM) to beat the queues. Bring all original documents and photocopies.'
  },
  {
    locationId: 'student-affairs',
    title: 'Student Affairs Unit 🎓',
    narrative: 'After clearance, visit Student Affairs to collect your hostel allocation form and register your student organization memberships. The SUG (Student Union Government) office is nearby.',
    tip: 'Ask about orientation week activities — it\'s the best way to meet fellow freshers!'
  },
  {
    locationId: 'ict-centre',
    title: 'ICT Centre — Register Your Courses 💻',
    narrative: 'The ICT Centre is where you register your courses online. You\'ll need your payment receipt to access the student portal. Staff are available to help with technical issues.',
    tip: 'Screenshot your course registration form — the network can be unreliable.'
  },
  {
    locationId: 'faculty-science',
    title: 'Your Faculty — Faculty of Science 🔬',
    narrative: 'This is the Faculty of Science, home to departments like Computer Science, Physics, Chemistry, Biology, and Mathematics. Find your department office to meet your HOD and course adviser.',
    tip: 'Check the department notice board daily for lecture schedules and announcements.'
  },
  {
    locationId: 'library',
    title: 'University Library — Your Study Hub 📚',
    narrative: 'The University Library has textbooks, journals, past exam questions, and quiet study areas. You\'ll spend many productive hours here. Get your library card early.',
    tip: 'The library has the most reliable Wi-Fi on campus (when the generator is running).'
  },
  {
    locationId: 'medical-centre',
    title: 'Medical Centre — Stay Healthy 🏥',
    narrative: 'Know where the Medical Centre is before you need it! They handle emergencies, routine check-ups, and pharmacy services. Emergency cases are treated 24/7.',
    tip: 'Register at the Medical Centre early and keep your health card with you always.'
  },
  {
    locationId: 'cafeterias',
    title: 'Time to Eat! — Cafeterias 🍽️',
    narrative: 'The campus cafeterias and food courts serve affordable local Nigerian dishes — rice, beans, yam porridge, soups, and snacks. "Mama Put" vendors offer the cheapest meals.',
    tip: 'Water sachets (pure water) are available everywhere. Stay hydrated!'
  },
  {
    locationId: 'hostel-area',
    title: 'Your New Home — Hostel Areas 🏠',
    narrative: 'The student hostels are on the eastern side of campus. Male and female blocks are separated. Common rooms, laundry areas, and reading rooms are shared facilities.',
    tip: 'Bring your own bedding, bucket, and provisions. Hostel allocation is first-come, first-served.'
  },
  {
    locationId: 'banking-atm',
    title: 'Banking & ATMs 🏧',
    narrative: 'ATM machines from First Bank, UBA, and Access Bank are available near the Main Gate area. You can do basic banking transactions here.',
    tip: 'Withdraw cash during weekdays — ATMs often run out on weekends. Keep some emergency cash.'
  }
];

// ---------------------------------------------------------------------------
// Campus Knowledge Base (for AI system prompt)
// ---------------------------------------------------------------------------
export function buildCampusKnowledgePrompt(): string {
  let prompt = `You are PocketWorld Campus Guide, an AI assistant for students at Chukwuemeka Odumegwu Ojukwu University (COOU), Uli Campus, in Ihiala LGA, Anambra State, Nigeria.

You have detailed knowledge of the campus layout, buildings, services, and student life. Answer questions helpfully and concisely. Always provide specific directions using landmarks.

CAMPUS LOCATIONS AND INFORMATION:
`;

  for (const loc of CAMPUS_LOCATIONS) {
    prompt += `
---
${loc.name} (${loc.category})
Coordinates: ${loc.lat}°N, ${loc.lng}°E
Description: ${loc.description}
Opening Hours: ${loc.openingHours}
Notes: ${loc.notes}
Nearby Landmarks: ${loc.landmarks.join(', ')}
`;
  }

  prompt += `
AVAILABLE ROUTES:
`;

  for (const route of CAMPUS_ROUTES) {
    prompt += `
${route.name}: ${route.description}
Distance: ${route.distance}, Duration: ${route.duration}
Directions: ${route.directions.join(' → ')}
`;
  }

  prompt += `
IMPORTANT TIPS FOR NEW STUDENTS:
- Always carry your student ID
- Arrive early for administrative processes to avoid queues  
- The campus has limited internet connectivity — PocketWorld works offline
- Okada (motorcycle taxis) are the main local transport
- Local food vendors ("Mama Put") offer affordable meals
- ATMs may run out of cash on weekends
- The library has the most reliable Wi-Fi
- Save security post numbers on your phone
- Water sachets (pure water) are readily available

Respond in a friendly, helpful tone. If asked about directions, provide step-by-step walking instructions using landmarks. If asked about a building, share its purpose, hours, and any useful tips.`;

  return prompt;
}

// ---------------------------------------------------------------------------
// Offline Q&A Fallback Dictionary
// (Used when Gemma is not available)
// ---------------------------------------------------------------------------
export const OFFLINE_QA: OfflineQA[] = [
  {
    keywords: ['main gate', 'entrance', 'enter', 'campus gate'],
    question: 'Where is the Main Gate?',
    answer: 'The COOU Main Gate is the primary entrance to the Uli Campus, located on the Uli-Ihiala Road. Security personnel are present 24/7. Show your admission letter or student ID to enter. Okada (motorcycle taxis) and buses drop off passengers here.'
  },
  {
    keywords: ['faculty of science', 'science faculty', 'computer science', 'physics', 'chemistry', 'biology'],
    question: 'How do I get to the Faculty of Science?',
    answer: 'From the Main Gate, walk straight past the Security Post and Administrative Building. At the junction near the Library, bear right. The Faculty of Science is about 350m from the gate (5–7 minutes walk). Computer Science department is on the second floor.'
  },
  {
    keywords: ['faculty of engineering', 'engineering', 'mechanical', 'electrical', 'civil'],
    question: 'Where is the Faculty of Engineering?',
    answer: 'The Faculty of Engineering is adjacent to the Faculty of Science, near the ICT Centre. From the Main Gate, walk past the Admin Building and continue straight. It\'s about 400m walk. Workshops require safety gear for entry.'
  },
  {
    keywords: ['library', 'study', 'books', 'reading', 'research'],
    question: 'Where is the Library?',
    answer: 'The University Library is centrally located, about 300m from the Main Gate. Walk past the Admin Building, continue through the central road, and bear left at the junction. Open Mon–Fri 8AM–8PM, Sat 9AM–4PM. You\'ll need a library card for borrowing.'
  },
  {
    keywords: ['medical', 'hospital', 'doctor', 'sick', 'health', 'clinic', 'pharmacy', 'emergency'],
    question: 'Where is the Medical Centre?',
    answer: 'The Medical Centre is about 200m from the Main Gate, near the Student Affairs Unit. Walk straight from the gate, pass the Admin area, and look for the red cross sign. Emergency cases are handled 24/7. Bring your student ID and health insurance card.'
  },
  {
    keywords: ['ict', 'computer', 'internet', 'registration', 'portal', 'wifi'],
    question: 'Where is the ICT Centre?',
    answer: 'The ICT Centre is near the Faculty of Engineering, opposite the Lecture Halls. This is where you do course registration online. Open Mon–Fri 8AM–5PM. Bring your payment receipt for portal access.'
  },
  {
    keywords: ['food', 'eat', 'restaurant', 'cafeteria', 'hungry', 'meal', 'buy food', 'mama put'],
    question: 'Where can I buy food on campus?',
    answer: 'The campus cafeterias and food courts are near the Hostel Areas, behind the Library. "Mama Put" vendors offer the cheapest local meals — rice, beans, yam, soups. Open Mon–Sat 7AM–7PM. Water sachets are available everywhere.'
  },
  {
    keywords: ['hostel', 'accommodation', 'room', 'stay', 'lodge', 'sleep', 'bed'],
    question: 'Where are the Hostels?',
    answer: 'Student hostels are on the eastern side of campus, about 450m from the Main Gate. Male and female blocks are separate and labeled. Hostel allocation is first-come, first-served through the Student Affairs Unit. Bring your own bedding and provisions.'
  },
  {
    keywords: ['atm', 'bank', 'money', 'cash', 'withdraw', 'transfer'],
    question: 'Where are the ATMs?',
    answer: 'ATM machines (First Bank, UBA, Access Bank) are near the Main Gate along the campus commercial area. ATMs are 24/7 but may run out of cash on weekends. Withdraw during weekdays and keep some emergency cash.'
  },
  {
    keywords: ['admin', 'registrar', 'clearance', 'admission', 'fees', 'bursary', 'documents'],
    question: 'Where is the Administrative Building?',
    answer: 'The Administrative Building is right after the Main Gate, near the flagpole area. It houses the VC\'s office, Registrar, and Bursary. Open Mon–Fri 8AM–4PM. Go early for admission clearance — queues can be long.'
  },
  {
    keywords: ['student affairs', 'welfare', 'sug', 'union', 'allocation'],
    question: 'Where is Student Affairs?',
    answer: 'The Student Affairs Unit is between the Admin Building and Medical Centre. Handles hostel allocation, student organization registration, and welfare matters. Open Mon–Fri 9AM–4PM.'
  },
  {
    keywords: ['lecture', 'class', 'classroom', 'hall', 'gst'],
    question: 'Where are the Lecture Halls?',
    answer: 'The Lecture Halls Complex is in the central campus area, near the ICT Centre. Hosts GST (General Studies) courses and large faculty lectures. Check notice boards for room assignments. Open Mon–Sat 7AM–8PM.'
  },
  {
    keywords: ['shuttle', 'transport', 'bus', 'okada', 'bike', 'town'],
    question: 'Where is the Shuttle Stop?',
    answer: 'The School Shuttle Stop is near the Main Gate and Banking area. Campus shuttles and okada (motorcycle taxis) connect to Uli town, Ihiala, and major junctions. Available 6AM–7PM. Fares are very affordable.'
  },
  {
    keywords: ['security', 'safety', 'police', 'report', 'lost', 'stolen', 'help'],
    question: 'Where is the Security Post?',
    answer: 'The Security Post is right at the Main Gate, visible from the shuttle stop. Campus security operates 24/7. Report emergencies, lost items, or suspicious activity here. Save their number on your phone.'
  },
  {
    keywords: ['onitsha', 'tracas', 'motor park', 'travel', 'journey', 'arrive'],
    question: 'How do I get from Onitsha to COOU?',
    answer: 'From Onitsha Tracas Motor Park, board a bus or minivan heading to Uli or Ihiala (about ₦500–₦800). The journey takes 1.5–2 hours through Nkpor, Nnewi, Ozubulu, and Ihiala. Alight at the COOU Main Gate — look for the university signboard.'
  },
  {
    keywords: ['lost', 'help', 'direction', 'where am i', 'confused', 'navigate'],
    question: 'I am lost on campus!',
    answer: 'Don\'t worry! Look for the nearest landmark — the Main Gate, Admin Building flagpole, or Library are visible from most points on campus. Ask any student or security guard for directions. Okada riders know every building by name. The Security Post at the Main Gate can always help.'
  }
];

/**
 * Offline search: fuzzy match campus locations by name, category, or description
 */
export function searchCampusLocations(query: string): CampusLocation[] {
  const q = query.toLowerCase().trim();
  if (!q) return CAMPUS_LOCATIONS;

  return CAMPUS_LOCATIONS.filter(loc => {
    const searchable = [
      loc.name,
      loc.category,
      loc.description,
      loc.notes,
      ...loc.landmarks
    ].join(' ').toLowerCase();

    // Split query into words and check if all words match
    const words = q.split(/\s+/);
    return words.every(word => searchable.includes(word));
  });
}

/**
 * Offline Q&A: find the best matching answer for a query
 */
export function findOfflineAnswer(query: string): OfflineQA | null {
  const q = query.toLowerCase().trim();
  if (!q) return null;

  let bestMatch: OfflineQA | null = null;
  let bestScore = 0;

  for (const qa of OFFLINE_QA) {
    let score = 0;
    for (const keyword of qa.keywords) {
      if (q.includes(keyword)) {
        score += keyword.length; // longer keyword matches score higher
      }
    }
    if (score > bestScore) {
      bestScore = score;
      bestMatch = qa;
    }
  }

  return bestScore > 0 ? bestMatch : null;
}

/**
 * Find the nearest campus location to given coordinates
 */
export function findNearestLocation(lat: number, lng: number): CampusLocation {
  let nearest = CAMPUS_LOCATIONS[0];
  let minDist = Infinity;

  for (const loc of CAMPUS_LOCATIONS) {
    const dlat = loc.lat - lat;
    const dlng = loc.lng - lng;
    const dist = Math.sqrt(dlat * dlat + dlng * dlng);
    if (dist < minDist) {
      minDist = dist;
      nearest = loc;
    }
  }

  return nearest;
}
