// ============================================================================
// AlumniConnect In-Memory & LocalStorage Reactive Store
// Pre-populated with verified database seed records
// ============================================================================

import {
  Profile,
  MentorProfile,
  MentorshipRequest,
  MentorshipSession,
  Conversation,
  Message,
  Notification,
  Opportunity,
  EventItem,
  FeedbackItem,
  CommunityPost,
  AuditLog,
  ResumeReview,
  InterviewQuestion,
  InterviewAttempt,
  CommunityPoll,
  AlumniBadge,
  UserRole,
  JobApplicationTracker,
  ApplicationStage,
  LinkedInReactionType,
  LinkedInConnection,
  WorkExperience,
  EducationItem,
  SkillItem,
  RecommendationItem,
  CompanyChapter,
  StudentTask,
  CareerGoal,
  HabitItem,
  FocusSession,
  KnowledgeNote,
  NoteFolder,
  DailyPlanSchedule,
  RoadmapMilestone,
  CareerRoadmap,
  GamificationProfile,
  AlumniReferralRequest,
  StudentProject,
  ReferralStatus,
  StartupPitch,
  CareerDoubt,
  DiscussionRoom,
  DiscussionMessage,
  MeetingSummary,
  SkillExchangeOffer,
  AlumniStory,
  OnboardingPreference,
  CampusSquad,
  PlacementDrive,
  UserPreferences,
  MentorshipActionItem,
  ContentReport,
} from '../types/database';
import { hashPassword, generateSecureOtp } from '../utils/security';
import { mailDispatcher } from './mailDispatcher';
import { supabaseService } from './supabaseService';

const STORAGE_KEY = 'alumniconnect_clean_state_v7';

export interface AuthCredential {
  userId: string;
  email: string;
  passwordHash: string;
  salt: string;
  role: UserRole;
  emailVerified: boolean;
  twoFactorEnabled: boolean;
  currentOtp?: string;
  otpExpiresAt?: number;
  lastLoginAt?: string;
}

export interface AppState {
  profiles: Profile[];
  mentorProfiles: MentorProfile[];
  requests: MentorshipRequest[];
  sessions: MentorshipSession[];
  conversations: Conversation[];
  messages: Message[];
  notifications: Notification[];
  opportunities: Opportunity[];
  savedOpportunities: string[];
  savedMentors: string[];
  events: EventItem[];
  eventRegistrations: { eventId: string; userId: string }[];
  feedback: FeedbackItem[];
  posts: CommunityPost[];
  auditLogs: AuditLog[];
  resumes: ResumeReview[];
  interviewQuestions: InterviewQuestion[];
  interviewAttempts: InterviewAttempt[];
  polls: CommunityPoll[];
  badges: AlumniBadge[];
  credentials: AuthCredential[];
  applications: JobApplicationTracker[];
  connections: LinkedInConnection[];
  experiences: WorkExperience[];
  education: EducationItem[];
  skillEndorsements: Record<string, SkillItem[]>;
  recommendations: RecommendationItem[];
  companies: CompanyChapter[];
  tasks: StudentTask[];
  goals: CareerGoal[];
  habits: HabitItem[];
  focusSessions: FocusSession[];
  notes: KnowledgeNote[];
  noteFolders: NoteFolder[];
  dailyPlans: DailyPlanSchedule[];
  roadmaps: CareerRoadmap[];
  gamification: Record<string, GamificationProfile>;
  referrals: AlumniReferralRequest[];
  projects: StudentProject[];
  startups: StartupPitch[];
  doubts: CareerDoubt[];
  discussionRooms: DiscussionRoom[];
  discussionMessages: DiscussionMessage[];
  meetingSummaries: MeetingSummary[];
  skillExchanges: SkillExchangeOffer[];
  alumniStories: AlumniStory[];
  onboardingPreferences: Record<string, OnboardingPreference>;
  campusSquads: CampusSquad[];
  placementDrives: PlacementDrive[];
  userPreferences?: Record<string, UserPreferences>;
  actionItems?: MentorshipActionItem[];
  contentReports?: ContentReport[];
  postBookmarks?: Record<string, string[]>;
  postLikesByUser?: Record<string, string[]>;
}

export const EMPTY_STATE: AppState = {
  profiles: [],
  mentorProfiles: [],
  requests: [],
  sessions: [],
  conversations: [],
  messages: [],
  notifications: [],
  opportunities: [],
  savedOpportunities: [],
  savedMentors: [],
  events: [],
  eventRegistrations: [],
  feedback: [],
  posts: [],
  auditLogs: [],
  resumes: [],
  interviewQuestions: [],
  interviewAttempts: [],
  polls: [],
  badges: [],
  credentials: [],
  applications: [],
  connections: [],
  experiences: [],
  education: [],
  skillEndorsements: {},
  recommendations: [],
  companies: [],
  tasks: [],
  goals: [],
  habits: [],
  focusSessions: [],
  notes: [],
  noteFolders: [],
  dailyPlans: [],
  roadmaps: [],
  gamification: {},
  referrals: [],
  projects: [],
  startups: [],
  doubts: [],
  discussionRooms: [],
  discussionMessages: [],
  meetingSummaries: [],
  skillExchanges: [],
  alumniStories: [],
  onboardingPreferences: {},
  campusSquads: [],
  placementDrives: [],
  userPreferences: {},
  actionItems: [],
  contentReports: [],
  postBookmarks: {},
  postLikesByUser: {},
};

const INITIAL_STATE: AppState = {
  profiles: [
    {
      id: '00000000-0000-0000-0000-000000000001',
      full_name: 'Dr. Robert Chen',
      email: 'admin.chen@atria.edu',
      role: 'admin',
      avatar_path: 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=150',
      headline: 'Dean of Alumni & Industry Partnerships',
      bio: 'Dedicated to fostering lifelong connections between students and our world-class alumni network.',
      institution: 'Atria Institute of Technology',
      department: 'Administration',
      graduation_year: 1998,
      location: 'San Francisco, CA',
      profile_visibility: 'public',
      profile_completion: 100,
      account_status: 'active',
      created_at: new Date(Date.now() - 365 * 86400000).toISOString(),
      updated_at: new Date().toISOString(),
    },
    {
      id: '00000000-0000-0000-0000-000000000002',
      full_name: 'Sarah Jenkins',
      email: 'sarah.jenkins@atria.edu',
      role: 'admin',
      avatar_path: 'https://images.unsplash.com/photo-1573496359142-b8d87734a5a2?w=150',
      headline: 'Director of Career Services & ASIP Coordinator',
      bio: 'Helping students discover opportunities and alumni give back to their alma mater.',
      institution: 'Atria Institute of Technology',
      department: 'Career Services',
      graduation_year: 2012,
      location: 'Boston, MA',
      profile_visibility: 'public',
      profile_completion: 100,
      account_status: 'active',
      created_at: new Date(Date.now() - 200 * 86400000).toISOString(),
      updated_at: new Date().toISOString(),
    },
    {
      id: '10000000-0000-0000-0000-000000000001',
      full_name: 'Priya Sharma',
      email: 'priya.sharma@alumni.atria.edu',
      role: 'mentor',
      avatar_path: 'https://images.unsplash.com/photo-1580489944761-15a19d654956?w=150',
      headline: 'Staff Software Engineer @ Google | Cloud & Distributed Systems',
      bio: 'Atria CS 2016. Passionate about large-scale distributed systems, Kubernetes, and mentoring women in engineering.',
      institution: 'Atria Institute of Technology',
      department: 'Computer Science & Engineering',
      graduation_year: 2016,
      location: 'Mountain View, CA',
      linkedin_url: 'https://linkedin.com/in/demo-priya',
      github_url: 'https://github.com/demo-priya',
      profile_visibility: 'public',
      profile_completion: 95,
      account_status: 'active',
      created_at: new Date(Date.now() - 150 * 86400000).toISOString(),
      updated_at: new Date().toISOString(),
    },
    {
      id: '10000000-0000-0000-0000-000000000002',
      full_name: 'David Kim',
      email: 'david.kim@alumni.atria.edu',
      role: 'mentor',
      avatar_path: 'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?w=150',
      headline: 'Principal Solutions Architect @ Microsoft Azure',
      bio: 'Helping developers scale cloud architectures. Glad to guide students on system design and enterprise cloud.',
      institution: 'Atria Institute of Technology',
      department: 'Electrical & Computer Engineering',
      graduation_year: 2014,
      location: 'Seattle, WA',
      linkedin_url: 'https://linkedin.com/in/demo-david',
      profile_visibility: 'public',
      profile_completion: 90,
      account_status: 'active',
      created_at: new Date(Date.now() - 140 * 86400000).toISOString(),
      updated_at: new Date().toISOString(),
    },
    {
      id: '10000000-0000-0000-0000-000000000003',
      full_name: 'Elena Rostova',
      email: 'elena.rostova@alumni.atria.edu',
      role: 'mentor',
      avatar_path: 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=150',
      headline: 'VP of Product @ Stripe | Former YC Founder',
      bio: 'Product leader passionate about fintech rails, API economy, developer experience, and early-stage startup advising.',
      institution: 'Atria Institute of Technology',
      department: 'Information Systems',
      graduation_year: 2013,
      location: 'New York, NY',
      linkedin_url: 'https://linkedin.com/in/demo-elena',
      profile_visibility: 'public',
      profile_completion: 95,
      account_status: 'active',
      created_at: new Date(Date.now() - 120 * 86400000).toISOString(),
      updated_at: new Date().toISOString(),
    },
    {
      id: '10000000-0000-0000-0000-000000000004',
      full_name: 'Marcus Johnson',
      email: 'marcus.j@alumni.atria.edu',
      role: 'mentor',
      avatar_path: 'https://images.unsplash.com/photo-1500648767791-00dcc994a43e?w=150',
      headline: 'Lead Research Scientist @ Anthropic | Generative AI & Alignment',
      bio: 'Focusing on LLM pretraining, RLHF, and safe AI systems. Open for research mentorship and graduate school advising.',
      institution: 'Atria Institute of Technology',
      department: 'Computer Science & Engineering',
      graduation_year: 2017,
      location: 'San Francisco, CA',
      linkedin_url: 'https://linkedin.com/in/demo-marcus',
      github_url: 'https://github.com/demo-marcus',
      profile_visibility: 'public',
      profile_completion: 100,
      account_status: 'active',
      created_at: new Date(Date.now() - 100 * 86400000).toISOString(),
      updated_at: new Date().toISOString(),
    },
    {
      id: '10000000-0000-0000-0000-000000000005',
      full_name: 'Ananya Patel',
      email: 'ananya.p@alumni.atria.edu',
      role: 'mentor',
      avatar_path: 'https://images.unsplash.com/photo-1573497019940-1c28c88b4f3e?w=150',
      headline: 'Engineering Manager @ Netflix | Streaming Infrastructure',
      bio: 'Managing high-throughput media encoding teams. Passionate about engineering leadership, culture, and career transitions.',
      institution: 'Atria Institute of Technology',
      department: 'Electronics & Communications',
      graduation_year: 2015,
      location: 'Los Gatos, CA',
      linkedin_url: 'https://linkedin.com/in/demo-ananya',
      profile_visibility: 'public',
      profile_completion: 92,
      account_status: 'active',
      created_at: new Date(Date.now() - 90 * 86400000).toISOString(),
      updated_at: new Date().toISOString(),
    },
    {
      id: '10000000-0000-0000-0000-000000000006',
      full_name: 'Lucas Silva',
      email: 'lucas.silva@alumni.atria.edu',
      role: 'mentor',
      avatar_path: 'https://images.unsplash.com/photo-1519085360753-af0119f7cbe7?w=150',
      headline: 'Quantitative Strategist @ Goldman Sachs',
      bio: 'Atria Math & CS dual major. Specializing in high-frequency statistical arbitrage, algorithmic trading, and Python/C++.',
      institution: 'Atria Institute of Technology',
      department: 'Mathematics & Computing',
      graduation_year: 2018,
      location: 'New York, NY',
      linkedin_url: 'https://linkedin.com/in/demo-lucas',
      profile_visibility: 'public',
      profile_completion: 88,
      account_status: 'active',
      created_at: new Date(Date.now() - 80 * 86400000).toISOString(),
      updated_at: new Date().toISOString(),
    },
    {
      id: '10000000-0000-0000-0000-000000000007',
      full_name: 'Chloe Zhao',
      email: 'chloe.zhao@alumni.atria.edu',
      role: 'mentor',
      avatar_path: 'https://images.unsplash.com/photo-1517841905240-472988babdf9?w=150',
      headline: 'Security Architect @ Cloudflare | Zero Trust & AppSec',
      bio: 'Protecting edge networks and securing web infrastructure. Can help students prepare for cybersecurity certs and roles.',
      institution: 'Atria Institute of Technology',
      department: 'Cybersecurity & Networks',
      graduation_year: 2019,
      location: 'Austin, TX',
      linkedin_url: 'https://linkedin.com/in/demo-chloe',
      github_url: 'https://github.com/demo-chloe',
      profile_visibility: 'public',
      profile_completion: 90,
      account_status: 'active',
      created_at: new Date(Date.now() - 70 * 86400000).toISOString(),
      updated_at: new Date().toISOString(),
    },
    {
      id: '10000000-0000-0000-0000-000000000008',
      full_name: 'James Wilson',
      email: 'james.w@alumni.atria.edu',
      role: 'mentor',
      avatar_path: 'https://images.unsplash.com/photo-1472099645785-5658abf4ff4e?w=150',
      headline: 'Staff Robotics Engineer @ Tesla Autopilot',
      bio: 'Autonomous systems, ROS2, computer vision, and embedded C++. Ready to guide aspiring robotics and hardware engineers.',
      institution: 'Atria Institute of Technology',
      department: 'Mechanical & Mechatronics',
      graduation_year: 2015,
      location: 'Palo Alto, CA',
      linkedin_url: 'https://linkedin.com/in/demo-james',
      profile_visibility: 'public',
      profile_completion: 94,
      account_status: 'active',
      created_at: new Date(Date.now() - 60 * 86400000).toISOString(),
      updated_at: new Date().toISOString(),
    },
    // Students
    {
      id: '20000000-0000-0000-0000-000000000001',
      full_name: 'Aarav Mehta',
      email: 'aarav.mehta@student.atria.edu',
      role: 'student',
      avatar_path: 'https://images.unsplash.com/photo-1539571696357-5a69c17a67c6?w=150',
      headline: 'Junior CS Major | Aspiring Distributed Systems Engineer',
      bio: 'Passionate about Go, Rust, and containerization. Seeking guidance for summer 2026 SWE internships.',
      institution: 'Atria Institute of Technology',
      department: 'Computer Science & Engineering',
      graduation_year: 2026,
      location: 'San Jose, CA',
      github_url: 'https://github.com/demo-aarav',
      profile_visibility: 'public',
      profile_completion: 75,
      account_status: 'active',
      created_at: new Date(Date.now() - 40 * 86400000).toISOString(),
      updated_at: new Date().toISOString(),
    },
    {
      id: '20000000-0000-0000-0000-000000000002',
      full_name: 'Sophia Martinez',
      email: 'sophia.m@student.atria.edu',
      role: 'student',
      avatar_path: 'https://images.unsplash.com/photo-1517841905240-472988babdf9?w=150',
      headline: 'Senior AI/Data Science Student',
      bio: 'Building computer vision models for healthcare diagnostics. Interested in research labs and ML engineering roles.',
      institution: 'Atria Institute of Technology',
      department: 'Data Science & Artificial Intelligence',
      graduation_year: 2025,
      location: 'Boston, MA',
      profile_visibility: 'public',
      profile_completion: 85,
      account_status: 'active',
      created_at: new Date(Date.now() - 35 * 86400000).toISOString(),
      updated_at: new Date().toISOString(),
    },
    {
      id: '20000000-0000-0000-0000-000000000003',
      full_name: 'Liam Nguyen',
      email: 'liam.nguyen@student.atria.edu',
      role: 'student',
      avatar_path: 'https://images.unsplash.com/photo-1501196354995-cbb51c65aaea?w=150',
      headline: 'Sophomore Information Systems Major',
      bio: 'Exploring product management and UI/UX design. Founder of Atria Design Club.',
      institution: 'Atria Institute of Technology',
      department: 'Information Systems',
      graduation_year: 2027,
      location: 'Chicago, IL',
      profile_visibility: 'public',
      profile_completion: 60,
      account_status: 'active',
      created_at: new Date(Date.now() - 30 * 86400000).toISOString(),
      updated_at: new Date().toISOString(),
    },
  ],

  mentorProfiles: [
    {
      profile_id: '10000000-0000-0000-0000-000000000001',
      current_company: 'Google',
      designation: 'Staff Software Engineer',
      industry: 'Software & Cloud',
      years_of_experience: 9,
      expertise: ['Distributed Systems', 'Cloud Architecture', 'System Design'],
      skills: ['Go', 'Kubernetes', 'GCP', 'Microservices', 'C++'],
      mentoring_topics: ['System Design Prep', 'Tech Interview Mastery', 'Career Transition', 'Resume Review'],
      availability: {
        days: ['Tuesday', 'Thursday'],
        time_window: '17:00 - 19:00 UTC',
        mode: 'virtual',
        notice_period_days: 2,
      },
      maximum_active_mentees: 5,
      verification_status: 'approved',
      average_rating: 4.95,
      total_reviews: 18,
      total_sessions_completed: 22,
      created_at: new Date(Date.now() - 150 * 86400000).toISOString(),
      updated_at: new Date().toISOString(),
    },
    {
      profile_id: '10000000-0000-0000-0000-000000000002',
      current_company: 'Microsoft',
      designation: 'Principal Solutions Architect',
      industry: 'Cloud & Enterprise',
      years_of_experience: 11,
      expertise: ['Cloud Strategy', 'Enterprise DevOps', 'Solutions Architecture'],
      skills: ['Azure', 'Terraform', 'C#', '.NET Core', 'Docker'],
      mentoring_topics: ['Cloud Certifications', 'Architecture Deep-Dive', 'Consulting Careers'],
      availability: {
        days: ['Monday', 'Wednesday'],
        time_window: '18:00 - 20:00 UTC',
        mode: 'virtual',
      },
      maximum_active_mentees: 4,
      verification_status: 'approved',
      average_rating: 4.88,
      total_reviews: 12,
      total_sessions_completed: 16,
      created_at: new Date(Date.now() - 140 * 86400000).toISOString(),
      updated_at: new Date().toISOString(),
    },
    {
      profile_id: '10000000-0000-0000-0000-000000000003',
      current_company: 'Stripe',
      designation: 'VP of Product',
      industry: 'Fintech',
      years_of_experience: 12,
      expertise: ['Product Strategy', 'Fintech APIs', 'Product Management'],
      skills: ['Product Roadmaps', 'User Research', 'Data Analysis', 'SQL', 'Fintech'],
      mentoring_topics: ['Product Management Prep', 'Startup Strategy', 'Executive Presence'],
      availability: {
        days: ['Friday'],
        time_window: '16:00 - 18:00 UTC',
        mode: 'virtual',
      },
      maximum_active_mentees: 3,
      verification_status: 'approved',
      average_rating: 4.98,
      total_reviews: 15,
      total_sessions_completed: 20,
      created_at: new Date(Date.now() - 120 * 86400000).toISOString(),
      updated_at: new Date().toISOString(),
    },
    {
      profile_id: '10000000-0000-0000-0000-000000000004',
      current_company: 'Anthropic',
      designation: 'Lead Research Scientist',
      industry: 'Artificial Intelligence',
      years_of_experience: 8,
      expertise: ['LLMs', 'Deep Learning', 'AI Alignment'],
      skills: ['PyTorch', 'Transformers', 'Python', 'RLHF', 'CUDA'],
      mentoring_topics: ['AI/ML Research', 'PhD / Grad School Prep', 'GenAI Architecture'],
      availability: {
        days: ['Saturday'],
        time_window: '14:00 - 17:00 UTC',
        mode: 'virtual',
      },
      maximum_active_mentees: 4,
      verification_status: 'approved',
      average_rating: 5.0,
      total_reviews: 14,
      total_sessions_completed: 19,
      created_at: new Date(Date.now() - 100 * 86400000).toISOString(),
      updated_at: new Date().toISOString(),
    },
    {
      profile_id: '10000000-0000-0000-0000-000000000005',
      current_company: 'Netflix',
      designation: 'Engineering Manager',
      industry: 'Media & Entertainment',
      years_of_experience: 10,
      expertise: ['Engineering Management', 'Streaming Media', 'Hiring'],
      skills: ['Java', 'Spring Boot', 'AWS', 'Kafka', 'Team Leadership'],
      mentoring_topics: ['Leadership Skills', 'Engineering Ladder Guidance', 'Mock Interviews'],
      availability: {
        days: ['Wednesday', 'Thursday'],
        time_window: '19:00 - 21:00 UTC',
        mode: 'virtual',
      },
      maximum_active_mentees: 5,
      verification_status: 'approved',
      average_rating: 4.9,
      total_reviews: 11,
      total_sessions_completed: 15,
      created_at: new Date(Date.now() - 90 * 86400000).toISOString(),
      updated_at: new Date().toISOString(),
    },
    {
      profile_id: '10000000-0000-0000-0000-000000000006',
      current_company: 'Goldman Sachs',
      designation: 'Quantitative Strategist',
      industry: 'Finance & Trading',
      years_of_experience: 7,
      expertise: ['Quantitative Trading', 'High-Frequency Systems', 'Financial Math'],
      skills: ['Python', 'C++', 'NumPy', 'Stochastic Calculus', 'Pandas'],
      mentoring_topics: ['Quant Interview Prep', 'Financial Engineering', 'Math to Tech Pivot'],
      availability: {
        days: ['Tuesday'],
        time_window: '18:00 - 20:00 UTC',
        mode: 'virtual',
      },
      maximum_active_mentees: 3,
      verification_status: 'approved',
      average_rating: 4.85,
      total_reviews: 9,
      total_sessions_completed: 13,
      created_at: new Date(Date.now() - 80 * 86400000).toISOString(),
      updated_at: new Date().toISOString(),
    },
    {
      profile_id: '10000000-0000-0000-0000-000000000007',
      current_company: 'Cloudflare',
      designation: 'Security Architect',
      industry: 'Cybersecurity',
      years_of_experience: 6,
      expertise: ['Zero Trust', 'Application Security', 'Threat Modeling'],
      skills: ['Rust', 'Cryptography', 'Linux', 'Network Protocols', 'Wireshark'],
      mentoring_topics: ['Cybersecurity Career Path', 'Security Certifications', 'Bug Bounty Guidance'],
      availability: {
        days: ['Monday', 'Thursday'],
        time_window: '17:30 - 19:30 UTC',
        mode: 'virtual',
      },
      maximum_active_mentees: 4,
      verification_status: 'approved',
      average_rating: 4.92,
      total_reviews: 10,
      total_sessions_completed: 14,
      created_at: new Date(Date.now() - 70 * 86400000).toISOString(),
      updated_at: new Date().toISOString(),
    },
    {
      profile_id: '10000000-0000-0000-0000-000000000008',
      current_company: 'Tesla',
      designation: 'Staff Robotics Engineer',
      industry: 'Automotive & Robotics',
      years_of_experience: 10,
      expertise: ['Robotics Software', 'Autonomous Navigation', 'Embedded Systems'],
      skills: ['C++', 'ROS2', 'SLAM', 'Computer Vision', 'Linux RT'],
      mentoring_topics: ['Robotics Careers', 'Hardware-Software Interfacing', 'Autonomous Vehicles'],
      availability: {
        days: ['Sunday'],
        time_window: '15:00 - 18:00 UTC',
        mode: 'virtual',
      },
      maximum_active_mentees: 4,
      verification_status: 'approved',
      average_rating: 4.94,
      total_reviews: 13,
      total_sessions_completed: 17,
      created_at: new Date(Date.now() - 60 * 86400000).toISOString(),
      updated_at: new Date().toISOString(),
    },
  ],

  requests: [
    {
      id: '30000000-0000-0000-0000-000000000001',
      student_id: '20000000-0000-0000-0000-000000000001',
      mentor_id: '10000000-0000-0000-0000-000000000001',
      topic: 'System Design & Kubernetes Career Prep',
      description: 'I am preparing for junior backend engineer interviews and would love feedback on designing high-throughput caching and RPC layers.',
      preferred_start_at: new Date(Date.now() + 2 * 86400000).toISOString(),
      status: 'accepted',
      mentor_response: 'Looking forward to our session! Bring your system architecture diagrams.',
      created_at: new Date(Date.now() - 2 * 86400000).toISOString(),
      updated_at: new Date(Date.now() - 1 * 86400000).toISOString(),
    },
    {
      id: '30000000-0000-0000-0000-000000000002',
      student_id: '20000000-0000-0000-0000-000000000002',
      mentor_id: '10000000-0000-0000-0000-000000000004',
      topic: 'LLM Alignment and Research Lab Application',
      description: 'Seeking advice on crafting a statement of purpose for top AI research labs and transitioning from CV to foundational LLMs.',
      preferred_start_at: new Date(Date.now() + 4 * 86400000).toISOString(),
      status: 'accepted',
      mentor_response: 'Glad to review your SOP and discuss Anthropic research methodologies.',
      created_at: new Date(Date.now() - 3 * 86400000).toISOString(),
      updated_at: new Date(Date.now() - 2 * 86400000).toISOString(),
    },
    {
      id: '30000000-0000-0000-0000-000000000003',
      student_id: '20000000-0000-0000-0000-000000000003',
      mentor_id: '10000000-0000-0000-0000-000000000003',
      topic: 'Transitioning from Engineering to Product Management',
      description: 'I have built multiple side projects and want to understand how APM programs evaluate undergraduate applicants.',
      preferred_start_at: new Date(Date.now() + 3 * 86400000).toISOString(),
      status: 'pending',
      created_at: new Date(Date.now() - 1 * 86400000).toISOString(),
      updated_at: new Date(Date.now() - 1 * 86400000).toISOString(),
    },
  ],

  sessions: [
    {
      id: '40000000-0000-0000-0000-000000000001',
      request_id: '30000000-0000-0000-0000-000000000001',
      student_id: '20000000-0000-0000-0000-000000000001',
      mentor_id: '10000000-0000-0000-0000-000000000001',
      title: 'Distributed Systems & Caching Architecture',
      start_at: new Date(Date.now() + 2 * 86400000).toISOString(),
      end_at: new Date(Date.now() + 2 * 86400000 + 45 * 60000).toISOString(),
      timezone: 'UTC',
      meeting_method: 'google_meet',
      meeting_url: 'https://meet.google.com/abc-xyz-demo',
      status: 'scheduled',
      created_at: new Date(Date.now() - 1 * 86400000).toISOString(),
      updated_at: new Date(Date.now() - 1 * 86400000).toISOString(),
    },
    {
      id: '40000000-0000-0000-0000-000000000002',
      request_id: '30000000-0000-0000-0000-000000000002',
      student_id: '20000000-0000-0000-0000-000000000002',
      mentor_id: '10000000-0000-0000-0000-000000000004',
      title: 'LLM Research Statement Review',
      start_at: new Date(Date.now() + 4 * 86400000).toISOString(),
      end_at: new Date(Date.now() + 4 * 86400000 + 60 * 60000).toISOString(),
      timezone: 'UTC',
      meeting_method: 'google_meet',
      meeting_url: 'https://meet.google.com/llm-research-demo',
      status: 'scheduled',
      created_at: new Date(Date.now() - 2 * 86400000).toISOString(),
      updated_at: new Date(Date.now() - 2 * 86400000).toISOString(),
    },
  ],

  conversations: [
    {
      id: '50000000-0000-0000-0000-000000000001',
      mentorship_request_id: '30000000-0000-0000-0000-000000000001',
      student_id: '20000000-0000-0000-0000-000000000001',
      mentor_id: '10000000-0000-0000-0000-000000000001',
      last_message_at: new Date(Date.now() - 20 * 3600000).toISOString(),
      created_at: new Date(Date.now() - 1 * 86400000).toISOString(),
    },
  ],

  messages: [
    {
      id: 'msg-1',
      conversation_id: '50000000-0000-0000-0000-000000000001',
      sender_id: '20000000-0000-0000-0000-000000000001',
      body: 'Hi Priya! Thank you so much for accepting my mentorship request. I have prepared a slide deck with the distributed cache architecture we discussed.',
      created_at: new Date(Date.now() - 24 * 3600000).toISOString(),
    },
    {
      id: 'msg-2',
      conversation_id: '50000000-0000-0000-0000-000000000001',
      sender_id: '10000000-0000-0000-0000-000000000001',
      body: 'Hello Aarav! Happy to help. Please review raft consensus and cache invalidation strategies prior to our call on Tuesday. See you on Google Meet!',
      created_at: new Date(Date.now() - 20 * 3600000).toISOString(),
    },
  ],

  notifications: [
    {
      id: 'notif-1',
      recipient_id: '20000000-0000-0000-0000-000000000001',
      type: 'session_scheduled',
      title: 'Mentorship Session Confirmed! 📅',
      body: 'Priya Sharma confirmed your session for Distributed Systems Architecture.',
      related_entity_type: 'mentorship_session',
      related_entity_id: '40000000-0000-0000-0000-000000000001',
      created_at: new Date(Date.now() - 20 * 3600000).toISOString(),
    },
    {
      id: 'notif-2',
      recipient_id: '20000000-0000-0000-0000-000000000001',
      type: 'announcement',
      title: 'Spring Career Fair Open for Registration',
      body: 'The 2026 Annual Career Fair is now published. Check the Events tab to reserve your spot.',
      created_at: new Date(Date.now() - 2 * 86400000).toISOString(),
    },
  ],

  opportunities: [
    {
      id: '70000000-0000-0000-0000-000000000001',
      posted_by: '10000000-0000-0000-0000-000000000001',
      title: 'Software Engineering Intern - Cloud Platforms',
      company: 'Google',
      company_logo_url: 'https://www.google.com/favicon.ico',
      description: 'Join our Cloud Spanner and Kubernetes core teams. 12-week summer internship for undergraduates in CS or related fields. Work alongside staff engineers.',
      opportunity_type: 'internship',
      location: 'Sunnyvale, CA',
      work_mode: 'hybrid',
      required_skills: ['Go', 'C++', 'Distributed Systems', 'Algorithms'],
      application_url: 'https://careers.google.com/jobs/results/demo',
      deadline: new Date(Date.now() + 30 * 86400000).toISOString(),
      moderation_status: 'approved',
      created_at: new Date(Date.now() - 5 * 86400000).toISOString(),
      updated_at: new Date().toISOString(),
    },
    {
      id: '70000000-0000-0000-0000-000000000002',
      posted_by: '10000000-0000-0000-0000-000000000003',
      title: 'Associate Product Manager (APM) - 2026 Cohort',
      company: 'Stripe',
      company_logo_url: 'https://stripe.com/favicon.ico',
      description: 'Rotational APM program across payments infrastructure, billing, and developer platform APIs.',
      opportunity_type: 'full_time',
      location: 'San Francisco, CA / New York, NY',
      work_mode: 'hybrid',
      required_skills: ['Product Strategy', 'Analytics', 'SQL', 'User Research'],
      application_url: 'https://stripe.com/jobs/demo',
      deadline: new Date(Date.now() + 45 * 86400000).toISOString(),
      moderation_status: 'approved',
      created_at: new Date(Date.now() - 4 * 86400000).toISOString(),
      updated_at: new Date().toISOString(),
    },
    {
      id: '70000000-0000-0000-0000-000000000003',
      posted_by: '10000000-0000-0000-0000-000000000004',
      title: 'AI Alignment & Safety Research Fellow',
      company: 'Anthropic',
      company_logo_url: 'https://anthropic.com/favicon.ico',
      description: 'Work directly with research scientists on interpretability, constitutional AI, and evaluations.',
      opportunity_type: 'fellowship',
      location: 'San Francisco, CA',
      work_mode: 'on_site',
      required_skills: ['PyTorch', 'Transformers', 'Linear Algebra', 'Python'],
      application_url: 'https://anthropic.com/careers/demo',
      deadline: new Date(Date.now() + 20 * 86400000).toISOString(),
      moderation_status: 'approved',
      created_at: new Date(Date.now() - 3 * 86400000).toISOString(),
      updated_at: new Date().toISOString(),
    },
    {
      id: '70000000-0000-0000-0000-000000000004',
      posted_by: '10000000-0000-0000-0000-000000000007',
      title: 'Junior Security Analyst - Edge Infrastructure',
      company: 'Cloudflare',
      company_logo_url: 'https://cloudflare.com/favicon.ico',
      description: 'Monitor real-time threat telemetry, mitigate automated bot campaigns, and assist in incident response.',
      opportunity_type: 'full_time',
      location: 'Austin, TX',
      work_mode: 'remote',
      required_skills: ['Linux', 'Networking', 'Python', 'Wireshark', 'Bash'],
      application_url: 'https://cloudflare.com/careers/demo',
      deadline: new Date(Date.now() + 60 * 86400000).toISOString(),
      moderation_status: 'approved',
      created_at: new Date(Date.now() - 2 * 86400000).toISOString(),
      updated_at: new Date().toISOString(),
    },
    {
      id: '70000000-0000-0000-0000-000000000005',
      posted_by: '10000000-0000-0000-0000-000000000008',
      title: 'Robotics Systems & Autopilot Engineering Intern',
      company: 'Tesla',
      company_logo_url: 'https://tesla.com/favicon.ico',
      description: 'Hands-on embedded robotics software development on real vehicle hardware test rigs.',
      opportunity_type: 'internship',
      location: 'Palo Alto, CA',
      work_mode: 'on_site',
      required_skills: ['C++', 'ROS2', 'Control Theory', 'Linux RT'],
      application_url: 'https://tesla.com/careers/demo',
      deadline: new Date(Date.now() + 25 * 86400000).toISOString(),
      moderation_status: 'approved',
      created_at: new Date(Date.now() - 1 * 86400000).toISOString(),
      updated_at: new Date().toISOString(),
    },
  ],

  savedOpportunities: ['70000000-0000-0000-0000-000000000001'],
  savedMentors: ['10000000-0000-0000-0000-000000000001'],

  events: [
    {
      id: '80000000-0000-0000-0000-000000000001',
      title: 'Atria Alumni Tech Summit: Navigating AI in 2026',
      description: 'Join alumni leaders from Google, Anthropic, and Microsoft for a 2-hour panel on the future of software engineering in the era of generative intelligence.',
      category: 'Panel Discussion',
      starts_at: new Date(Date.now() + 5 * 86400000).toISOString(),
      ends_at: new Date(Date.now() + 5 * 86400000 + 2 * 3600000).toISOString(),
      timezone: 'UTC',
      location: 'Virtual Auditorium & Atria Hall A',
      meeting_url: 'https://meet.google.com/summit-apex-2026',
      capacity: 250,
      organizer_id: '00000000-0000-0000-0000-000000000001',
      status: 'published',
      registered_count: 84,
      created_at: new Date(Date.now() - 10 * 86400000).toISOString(),
      updated_at: new Date().toISOString(),
    },
    {
      id: '80000000-0000-0000-0000-000000000002',
      title: 'Mastering the FAANG System Design Interview',
      description: 'Live interactive breakdown of URL shorteners, distributed caches, and rate limiters with Priya Sharma (Staff Eng @ Google).',
      category: 'Workshop',
      starts_at: new Date(Date.now() + 9 * 86400000).toISOString(),
      ends_at: new Date(Date.now() + 9 * 86400000 + 2 * 3600000).toISOString(),
      timezone: 'UTC',
      location: 'Zoom Webinar Room 1',
      meeting_url: 'https://zoom.us/j/demo-faang-prep',
      capacity: 150,
      organizer_id: '10000000-0000-0000-0000-000000000001',
      status: 'published',
      registered_count: 62,
      created_at: new Date(Date.now() - 8 * 86400000).toISOString(),
      updated_at: new Date().toISOString(),
    },
    {
      id: '80000000-0000-0000-0000-000000000003',
      title: 'Annual Spring Engineering & Fintech Career Fair',
      description: 'Meet top recruiters and alumni engineers from over 35 partner companies. Bring updated resumes and portfolios.',
      category: 'Career Fair',
      starts_at: new Date(Date.now() + 14 * 86400000).toISOString(),
      ends_at: new Date(Date.now() + 14 * 86400000 + 6 * 3600000).toISOString(),
      timezone: 'UTC',
      location: 'Campus Student Union Grand Hall',
      capacity: 500,
      organizer_id: '00000000-0000-0000-0000-000000000002',
      status: 'published',
      registered_count: 210,
      created_at: new Date(Date.now() - 6 * 86400000).toISOString(),
      updated_at: new Date().toISOString(),
    },
  ],

  eventRegistrations: [
    { eventId: '80000000-0000-0000-0000-000000000001', userId: '20000000-0000-0000-0000-000000000001' },
  ],

  feedback: [
    {
      id: '60000000-0000-0000-0000-000000000001',
      session_id: '40000000-0000-0000-0000-000000000001',
      student_id: '20000000-0000-0000-0000-000000000001',
      mentor_id: '10000000-0000-0000-0000-000000000001',
      rating: 5,
      review: 'Priya was extraordinarily insightful! She walked me through how Google designs distributed caching and gave actionable pointers on landing my summer internship.',
      moderation_status: 'approved',
      created_at: new Date(Date.now() - 5 * 86400000).toISOString(),
    },
  ],

  posts: [
    {
      id: '90000000-0000-0000-0000-000000000001',
      author_id: '10000000-0000-0000-0000-000000000001',
      content: 'Excited to announce our team at Google Cloud is hiring summer 2026 interns! As an Atria alumna (CS 2016), I love seeing applications from our campus. Check out the opportunities tab and reach out for a referral or resume review session.',
      post_type: 'hiring',
      likes_count: 48,
      comments_count: 3,
      created_at: new Date(Date.now() - 1 * 86400000).toISOString(),
      comments: [
        {
          id: 'c-1',
          post_id: '90000000-0000-0000-0000-000000000001',
          author_id: '20000000-0000-0000-0000-000000000001',
          content: 'Thank you Priya! Just sent my application through the portal.',
          created_at: new Date(Date.now() - 18 * 3600000).toISOString(),
        },
      ],
    },
    {
      id: '90000000-0000-0000-0000-000000000002',
      author_id: '10000000-0000-0000-0000-000000000004',
      content: 'Advice for undergraduates thinking about AI/ML research: do not just read papers—reproduce them. Build a minimal transformer from scratch in PyTorch, write a 2-page synthesis on failure modes, and put it on GitHub. That will teach you 10x more than certifications.',
      post_type: 'advice',
      likes_count: 89,
      comments_count: 5,
      created_at: new Date(Date.now() - 2 * 86400000).toISOString(),
    },
    {
      id: '90000000-0000-0000-0000-000000000003',
      author_id: '20000000-0000-0000-0000-000000000001',
      content: 'Huge shoutout to the AlumniConnect platform! Had an incredible 1-on-1 mentorship session on distributed systems caching. Highly recommend every junior book a slot with our alumni mentors.',
      post_type: 'milestone',
      likes_count: 34,
      comments_count: 2,
      created_at: new Date(Date.now() - 12 * 3600000).toISOString(),
    },
  ],

  auditLogs: [
    {
      id: 'audit-1',
      actor_id: '00000000-0000-0000-0000-000000000001',
      action: 'verify_mentor',
      entity_type: 'mentor_profile',
      entity_id: '10000000-0000-0000-0000-000000000001',
      metadata: { status: 'approved', notes: 'Alumna verified via LinkedIn & Atria Registrar' },
      created_at: new Date(Date.now() - 150 * 86400000).toISOString(),
    },
  ],

  resumes: [
    {
      id: 'res-1',
      student_id: '20000000-0000-0000-0000-000000000001',
      title: 'Backend Systems & Distributed Go Resume',
      target_role: 'Software Engineer Intern (Cloud Platforms)',
      resume_url: 'https://raw.githubusercontent.com/demo/resume-aarav.pdf',
      notes: 'Applying for summer 2026 SWE internships at Google Cloud, Cloudflare, and Datadog.',
      status: 'reviewed',
      mentor_id: '10000000-0000-0000-0000-000000000001',
      feedback_text: 'Solid technical depth on the Raft consensus side project! Suggest quantifying the RPC latency improvements (e.g. reduced p99 latency from 140ms to 24ms). On your work experience, highlight the Docker and Kubernetes orchestration responsibilities at the top.',
      rating: 5,
      rubric: {
        impact_metrics: 5,
        formatting_clarity: 4,
        technical_depth: 5,
        role_relevance: 5,
      },
      created_at: new Date(Date.now() - 5 * 86400000).toISOString(),
      reviewed_at: new Date(Date.now() - 3 * 86400000).toISOString(),
    },
    {
      id: 'res-2',
      student_id: '20000000-0000-0000-0000-000000000002',
      title: 'Computer Vision & Deep Learning Research CV',
      target_role: 'AI Alignment & Safety Research Fellow',
      resume_url: 'https://raw.githubusercontent.com/demo/resume-sophia.pdf',
      notes: 'Targeting research residencies and Anthropic fellow positions.',
      status: 'pending_review',
      created_at: new Date(Date.now() - 1 * 86400000).toISOString(),
    },
  ],

  interviewQuestions: [
    {
      id: 'q-1',
      company: 'Google',
      role_category: 'System Design',
      title: 'Design a Distributed Rate Limiter for 100M Requests/Sec',
      difficulty: 'Hard',
      prompt: 'Design a multi-region API rate limiting service that protects downstream internal microservices from sudden traffic spikes, supports tiered client quotas (IP, API key, user ID), and maintains sub-millisecond overhead.',
      key_points: [
        'Token bucket vs. sliding window counter trade-offs',
        'Redis clustered counters with Lua script atomicity',
        'Local memory caching with asynchronous batch synchronisation',
        'Graceful degradation when the rate limiting cluster is degraded',
      ],
      sample_framework: '1. Functional requirements (sub-ms latency, multi-tenant). 2. Scale estimation: 100M req/sec. 3. High-level architecture: API Gateway -> In-memory Envoy filters -> Redis Cluster. 4. Fault tolerance: Fail-open strategy.',
      suggested_mentor_topic: 'System Design Prep',
      practice_count: 142,
    },
    {
      id: 'q-2',
      company: 'Stripe',
      role_category: 'System Design',
      title: 'Idempotent Payment Processing & Webhook Delivery Engine',
      difficulty: 'Medium',
      prompt: 'Design an idempotent payment mutation pipeline where network timeouts do not result in double charging. Include a reliable webhook dispatch mechanism with exponential backoff and dead-letter queues.',
      key_points: [
        'Unique Idempotency-Key header persistence in PostgreSQL/Redis with TTL',
        'Database transactions with optimistic locking',
        'Transactional outbox pattern for guaranteed webhook dispatch',
        'HMAC SHA-256 signature verification for downstream subscribers',
      ],
      sample_framework: '1. API client generates V4 UUID. 2. Lock acquire on Idempotency-Key. 3. If cached response exists, replay exact HTTP status. 4. If in-flight, return 409 Conflict.',
      suggested_mentor_topic: 'Architecture Deep-Dive',
      practice_count: 98,
    },
    {
      id: 'q-3',
      company: 'Anthropic',
      role_category: 'Machine Learning',
      title: 'Architecting an Enterprise RAG Pipeline with Hybrid Vector Search',
      difficulty: 'Hard',
      prompt: 'Design an end-to-end Retrieval Augmented Generation pipeline across 50M technical research papers. Address chunking strategies, semantic embedding drift, hybrid BM25 + dense vector ranking, and hallucination reduction.',
      key_points: [
        'Hierarchical document chunking with parent-child document retrieval',
        'Reciprocal Rank Fusion (RRF) combining dense cosine similarity and sparse BM25',
        'Cross-encoder re-ranking step before LLM prompt assembly',
        'Guardrails for prompt injection and context window management',
      ],
      sample_framework: 'Ingestion pipeline (Document parsers -> Chunking -> Embedding models -> Vector DB) -> Query pipeline (Query expansion -> Hybrid search -> Cohere ReRank -> LLM synthesis).',
      suggested_mentor_topic: 'GenAI Architecture',
      practice_count: 85,
    },
    {
      id: 'q-4',
      company: 'Goldman Sachs',
      role_category: 'Quant Finance',
      title: 'Low-Latency Limit Order Book & Matching Engine',
      difficulty: 'Hard',
      prompt: 'Implement the core data structures for a price-time priority limit order book that handles Bid and Ask orders with O(1) order cancellation and O(1) best price lookup.',
      key_points: [
        'Doubly linked list of orders at each discrete price level',
        'Balanced Binary Search Tree (Red-Black) or B-Tree of price levels',
        'Hash map mapping orderId to list node pointer for instantaneous cancellation',
        'Lock-free single-writer event queue architecture',
      ],
      sample_framework: 'Price map storing pointers to DoublyLinkedList<Order>. Order cancellation removes node in O(1) without iterating.',
      suggested_mentor_topic: 'Quant Interview Prep',
      practice_count: 67,
    },
  ],

  interviewAttempts: [
    {
      id: 'att-1',
      question_id: 'q-1',
      user_id: '20000000-0000-0000-0000-000000000001',
      notes_solution: 'Implemented token bucket algorithm with sliding window counters in Go. Discussed Redis Lua scripts to avoid race conditions.',
      status: 'completed',
      created_at: new Date(Date.now() - 2 * 86400000).toISOString(),
    },
  ],

  polls: [
    {
      id: 'poll-1',
      author_id: '10000000-0000-0000-0000-000000000001',
      question: 'Which masterclass topic should our alumni host for the upcoming ASIP Weekend Summit?',
      options: [
        { id: 'opt-1', text: 'Distributed Systems & Kubernetes at Scale', votes: 46 },
        { id: 'opt-2', text: 'Building Autonomous LLM Agents (RAG & Tools)', votes: 72 },
        { id: 'opt-3', text: 'Fintech APIs & Payment Rails Architecture', votes: 28 },
        { id: 'opt-4', text: 'Cracking the FAANG System Design Interview', votes: 64 },
      ],
      total_votes: 210,
      created_at: new Date(Date.now() - 2 * 86400000).toISOString(),
    },
  ],

  badges: [
    {
      id: 'bdg-1',
      user_id: '10000000-0000-0000-0000-000000000001',
      badge_type: 'top_mentor',
      title: 'Top Rated Mentor 2026',
      description: 'Maintained 4.9+ star rating across 20+ completed undergraduate sessions.',
      icon_name: 'Award',
      awarded_at: new Date(Date.now() - 60 * 86400000).toISOString(),
    },
    {
      id: 'bdg-2',
      user_id: '10000000-0000-0000-0000-000000000001',
      badge_type: 'faang_alum',
      title: 'Staff Google Engineer',
      description: 'Atria CS Alumna leading cloud architecture at Google.',
      icon_name: 'Sparkles',
      awarded_at: new Date(Date.now() - 100 * 86400000).toISOString(),
    },
  ],

  credentials: [
    {
      userId: '00000000-0000-0000-0000-000000000001',
      email: 'admin.chen@atria.edu',
      passwordHash: '477032feb6c3125e6280adb3c107dd93e2d2d7582747317986797cf4d384c059', // Password123!
      salt: 'alumniconnect_salt_2026',
      role: 'admin',
      emailVerified: true,
      twoFactorEnabled: false,
    },
    {
      userId: '00000000-0000-0000-0000-000000000002',
      email: 'sarah.jenkins@atria.edu',
      passwordHash: '477032feb6c3125e6280adb3c107dd93e2d2d7582747317986797cf4d384c059',
      salt: 'alumniconnect_salt_2026',
      role: 'admin',
      emailVerified: true,
      twoFactorEnabled: false,
    },
    {
      userId: '10000000-0000-0000-0000-000000000001',
      email: 'priya.sharma@alumni.atria.edu',
      passwordHash: '477032feb6c3125e6280adb3c107dd93e2d2d7582747317986797cf4d384c059',
      salt: 'alumniconnect_salt_2026',
      role: 'mentor',
      emailVerified: true,
      twoFactorEnabled: false,
    },
    {
      userId: '20000000-0000-0000-0000-000000000001',
      email: 'aarav.mehta@atria.edu',
      passwordHash: '477032feb6c3125e6280adb3c107dd93e2d2d7582747317986797cf4d384c059',
      salt: 'alumniconnect_salt_2026',
      role: 'student',
      emailVerified: true,
      twoFactorEnabled: false,
    },
  ],
  applications: [
    {
      id: 'app-001',
      user_id: '20000000-0000-0000-0000-000000000001',
      company: 'Google',
      position: 'Software Engineering Intern (Summer 2026)',
      location: 'Mountain View, CA (Hybrid)',
      stage: 'interviewing',
      applied_date: '2026-11-01',
      interview_date: '2026-11-25 15:00 UTC',
      salary: '$54/hr + housing stipend',
      notes: 'Round 1 technical phone screen completed. System design & coding scheduled next Tuesday with Priya Sharma referral!',
      created_at: new Date(Date.now() - 18 * 86400000).toISOString(),
      updated_at: new Date().toISOString(),
    },
    {
      id: 'app-002',
      user_id: '20000000-0000-0000-0000-000000000001',
      company: 'Microsoft Azure',
      position: 'Cloud Solutions Engineering Intern',
      location: 'Seattle, WA (Remote)',
      stage: 'applied',
      applied_date: '2026-11-10',
      salary: '$50/hr',
      notes: 'Applied through AlumniConnect campus referral. Application in recruiter review.',
      created_at: new Date(Date.now() - 9 * 86400000).toISOString(),
      updated_at: new Date().toISOString(),
    },
    {
      id: 'app-003',
      user_id: '20000000-0000-0000-0000-000000000001',
      company: 'Stripe',
      position: 'Frontend Platform Engineering Intern',
      location: 'New York, NY',
      stage: 'saved',
      applied_date: '2026-11-15',
      salary: '$56/hr',
      notes: 'Spoke to Elena Rostova during 1-on-1 mentorship session. Preparing portfolio before applying.',
      created_at: new Date(Date.now() - 4 * 86400000).toISOString(),
      updated_at: new Date().toISOString(),
    },
  ],
  connections: [
    {
      id: 'conn-01',
      requester_id: '10000000-0000-0000-0000-000000000001', // Priya Sharma
      receiver_id: '20000000-0000-0000-0000-000000000001', // Aarav Mehta
      status: 'pending',
      created_at: new Date(Date.now() - 2 * 86400000).toISOString(),
      note: 'Hi Aarav, saw your project on distributed systems. Would love to connect and guide your cloud prep!',
    },
    {
      id: 'conn-02',
      requester_id: '10000000-0000-0000-0000-000000000004', // Marcus Johnson
      receiver_id: '20000000-0000-0000-0000-000000000001',
      status: 'pending',
      created_at: new Date(Date.now() - 1 * 86400000).toISOString(),
      note: 'Great questions during the AI workshop. Happy to connect as a fellow Atria alum.',
    },
    {
      id: 'conn-03',
      requester_id: '10000000-0000-0000-0000-000000000002', // David Kim
      receiver_id: '20000000-0000-0000-0000-000000000001',
      status: 'accepted',
      created_at: new Date(Date.now() - 14 * 86400000).toISOString(),
    },
    {
      id: 'conn-04',
      requester_id: '10000000-0000-0000-0000-000000000003', // Elena Rostova
      receiver_id: '20000000-0000-0000-0000-000000000001',
      status: 'accepted',
      created_at: new Date(Date.now() - 20 * 86400000).toISOString(),
    },
  ],
  experiences: [
    {
      id: 'exp-01',
      user_id: '10000000-0000-0000-0000-000000000001',
      title: 'Staff Software Engineer',
      company: 'Google',
      company_logo: 'https://www.google.com/favicon.ico',
      location: 'Sunnyvale, CA & Bangalore',
      work_mode: 'Hybrid',
      employment_type: 'Full-time',
      start_date: 'Jan 2021',
      is_current: true,
      description: 'Lead engineer on Google Cloud Spanner distributed consensus engine. Mentoring junior Atria engineers.',
      skills: ['Distributed Systems', 'Go', 'Kubernetes', 'Cloud Architecture'],
    },
    {
      id: 'exp-02',
      user_id: '10000000-0000-0000-0000-000000000001',
      title: 'Senior Software Engineer',
      company: 'Microsoft',
      company_logo: 'https://www.microsoft.com/favicon.ico',
      location: 'Redmond, WA',
      work_mode: 'On-site',
      employment_type: 'Full-time',
      start_date: 'Jul 2018',
      end_date: 'Dec 2020',
      is_current: false,
      description: 'Built high-throughput telemetry pipelines for Azure Core compute fabrics handling 2M+ events/sec.',
      skills: ['C++', 'Azure', 'Microservices', 'Distributed Systems'],
    },
    {
      id: 'exp-03',
      user_id: '10000000-0000-0000-0000-000000000004',
      title: 'Lead Research Scientist',
      company: 'Anthropic',
      company_logo: 'https://anthropic.com/favicon.ico',
      location: 'San Francisco, CA',
      work_mode: 'Hybrid',
      employment_type: 'Full-time',
      start_date: 'Aug 2022',
      is_current: true,
      description: 'Leading mechanistic interpretability and constitutional AI alignment research for frontier models.',
      skills: ['PyTorch', 'Large Language Models', 'Reinforcement Learning', 'AI Safety'],
    },
    {
      id: 'exp-04',
      user_id: '20000000-0000-0000-0000-000000000001',
      title: 'Undergraduate Research Assistant',
      company: 'Atria Institute of Technology',
      location: 'Bangalore, India',
      work_mode: 'On-site',
      employment_type: 'Part-time',
      start_date: 'Aug 2024',
      is_current: true,
      description: 'Conducting benchmarks on edge ML quantization and vector databases in the Atria High-Performance Lab.',
      skills: ['Python', 'Docker', 'React', 'TypeScript'],
    },
  ],
  education: [
    {
      id: 'edu-01',
      user_id: '10000000-0000-0000-0000-000000000001',
      institution: 'Atria Institute of Technology',
      degree: 'Bachelor of Engineering (B.E.)',
      field_of_study: 'Computer Science and Engineering',
      start_year: 2012,
      end_year: 2016,
      grade: 'First Class with Distinction (9.4 CGPA)',
      activities: 'Lead Organizer of Atria TechFest, President of ACM Student Chapter',
      description: 'Specialized in Algorithms, Distributed Systems, and Network Protocols.',
    },
    {
      id: 'edu-02',
      user_id: '10000000-0000-0000-0000-000000000004',
      institution: 'Atria Institute of Technology',
      degree: 'Bachelor of Engineering (B.E.)',
      field_of_study: 'Computer Science and Engineering',
      start_year: 2014,
      end_year: 2018,
      grade: 'Gold Medalist (9.7 CGPA)',
      activities: 'Competitive Programming Club Lead, Robotics Society',
      description: 'Published 2 IEEE papers in undergraduate research program.',
    },
    {
      id: 'edu-03',
      user_id: '20000000-0000-0000-0000-000000000001',
      institution: 'Atria Institute of Technology',
      degree: 'Bachelor of Engineering (B.E.) Candidate',
      field_of_study: 'Computer Science and Engineering',
      start_year: 2022,
      end_year: 2026,
      grade: '8.9 CGPA (Current)',
      activities: 'Atria Hackathon Core Team, Web Development Lead',
      description: 'Focusing on Cloud Architecture, Distributed Systems, and Full-Stack Engineering.',
    },
  ],
  skillEndorsements: {
    '10000000-0000-0000-0000-000000000001': [
      { name: 'Distributed Systems', endorsements_count: 42, endorsed_by: ['user-1', 'user-2', 'user-3'] },
      { name: 'Go (Golang)', endorsements_count: 38, endorsed_by: ['user-1', 'user-4'] },
      { name: 'Kubernetes', endorsements_count: 31, endorsed_by: ['user-2', 'user-3'] },
      { name: 'Cloud Architecture', endorsements_count: 29, endorsed_by: ['user-1'] },
      { name: 'System Design', endorsements_count: 45, endorsed_by: ['user-1', 'user-2', 'user-4'] },
    ],
    '20000000-0000-0000-0000-000000000001': [
      { name: 'React', endorsements_count: 14, endorsed_by: ['10000000-0000-0000-0000-000000000001'] },
      { name: 'TypeScript', endorsements_count: 12, endorsed_by: ['10000000-0000-0000-0000-000000000002'] },
      { name: 'Node.js', endorsements_count: 9, endorsed_by: [] },
      { name: 'SQL & PostgreSQL', endorsements_count: 15, endorsed_by: ['10000000-0000-0000-0000-000000000001'] },
    ],
  },
  recommendations: [
    {
      id: 'rec-01',
      author_id: '10000000-0000-0000-0000-000000000001',
      recipient_id: '20000000-0000-0000-0000-000000000001',
      relationship: 'Priya mentored Aarav through the Atria ASIP program',
      text: 'Aarav is an exceptional engineering student at Atria. During our 1-on-1 mentorship sessions, he demonstrated deep curiosity for distributed systems and tackled complex system design concepts rapidly. Any company hiring him for an internship will be lucky to have him!',
      created_at: new Date(Date.now() - 5 * 86400000).toISOString(),
    },
    {
      id: 'rec-02',
      author_id: '00000000-0000-0000-0000-000000000001',
      recipient_id: '10000000-0000-0000-0000-000000000001',
      relationship: 'Dr. Robert Chen taught Priya at Atria',
      text: 'Priya was one of the brightest graduates from Atria CSE Class of 2016. Her technical leadership at Google and continued dedication to mentoring Atria students showcases the pinnacle of alumni excellence.',
      created_at: new Date(Date.now() - 30 * 86400000).toISOString(),
    },
  ],
  companies: [
    {
      id: 'comp-google',
      name: 'Google',
      domain: 'google.com',
      logo: 'https://www.google.com/favicon.ico',
      industry: 'Internet & Cloud Technology',
      headquarters: 'Mountain View, CA & Bangalore (RMZ Infinity)',
      description: 'Google’s mission is to organize the world’s information and make it universally accessible and useful.',
      alumni_count: 28,
      open_roles_count: 6,
      key_alumni: [
        { name: 'Priya Sharma', role: 'Staff Software Engineer', avatar: 'https://images.unsplash.com/photo-1580489944761-15a19d654956?w=150', batch: '2016' },
      ],
    },
    {
      id: 'comp-microsoft',
      name: 'Microsoft',
      domain: 'microsoft.com',
      logo: 'https://www.microsoft.com/favicon.ico',
      industry: 'Software & Cloud Services',
      headquarters: 'Redmond, WA & Bangalore (Prestige Ferns)',
      description: 'Empowering every person and organization on the planet to achieve more with Azure, AI, and developer tools.',
      alumni_count: 34,
      open_roles_count: 8,
      key_alumni: [
        { name: 'David Kim', role: 'Principal Architect @ Azure', avatar: 'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?w=150', batch: '2014' },
      ],
    },
    {
      id: 'comp-amazon',
      name: 'Amazon',
      domain: 'amazon.com',
      logo: 'https://www.amazon.com/favicon.ico',
      industry: 'E-Commerce & Cloud Infrastructure',
      headquarters: 'Seattle, WA & Bangalore (WTC Malleshwaram)',
      description: 'Earth’s most customer-centric company, pioneering AWS cloud, fulfillment, and Alexa AI.',
      alumni_count: 42,
      open_roles_count: 12,
      key_alumni: [
        { name: 'Karthik Rao', role: 'Senior SDE @ AWS Lambda', avatar: 'https://images.unsplash.com/photo-1500648767791-00dcc994a43e?w=150', batch: '2018' },
      ],
    },
    {
      id: 'comp-cisco',
      name: 'Cisco',
      domain: 'cisco.com',
      logo: 'https://www.cisco.com/favicon.ico',
      industry: 'Networking & Cybersecurity',
      headquarters: 'San Jose, CA & Bangalore (Cessna Business Park)',
      description: 'The worldwide leader in technology that powers the Internet, enterprise routing, and zero trust security.',
      alumni_count: 26,
      open_roles_count: 4,
      key_alumni: [
        { name: 'Vikram Joshi', role: 'Technical Lead @ IOS-XR', avatar: 'https://images.unsplash.com/photo-1472099645785-5658abf4ff4e?w=150', batch: '2017' },
      ],
    },
    {
      id: 'comp-anthropic',
      name: 'Anthropic',
      domain: 'anthropic.com',
      logo: 'https://anthropic.com/favicon.ico',
      industry: 'Artificial Intelligence & Safety',
      headquarters: 'San Francisco, CA',
      description: 'An AI safety and research company that builds reliable, beneficial AI systems including Claude.',
      alumni_count: 5,
      open_roles_count: 3,
      key_alumni: [
        { name: 'Marcus Johnson', role: 'Lead Research Scientist', avatar: 'https://images.unsplash.com/photo-1500648767791-00dcc994a43e?w=150', batch: '2018' },
      ],
    },
    {
      id: 'comp-stripe',
      name: 'Stripe',
      domain: 'stripe.com',
      logo: 'https://stripe.com/favicon.ico',
      industry: 'Financial Technology',
      headquarters: 'San Francisco & Dublin (Global Remote)',
      description: 'Financial infrastructure for the internet. Millions of businesses use Stripe to accept payments.',
      alumni_count: 9,
      open_roles_count: 5,
      key_alumni: [
        { name: 'Elena Rostova', role: 'VP of Product', avatar: 'https://images.unsplash.com/photo-1573496359142-b8d87734a5a2?w=150', batch: '2017' },
      ],
    },
  ],
  tasks: [
    {
      id: 'task-101',
      user_id: '20000000-0000-0000-0000-000000000001',
      title: 'Complete LeetCode Blind 75: Binary Trees & Graphs',
      description: 'Solve 12 medium questions on recursion, DFS, BFS, and lowest common ancestor for upcoming Google interview.',
      priority: 'high',
      status: 'in_progress',
      category: 'Coding',
      due_date: '2026-12-05',
      tags: ['Algorithms', 'LeetCode', 'Trees'],
      subtasks: [
        { id: 'st-1', title: 'Validate Binary Search Tree', completed: true },
        { id: 'st-2', title: 'Binary Tree Level Order Traversal', completed: true },
        { id: 'st-3', title: 'Lowest Common Ancestor of a BST', completed: false },
        { id: 'st-4', title: 'Course Schedule (Graph Topological Sort)', completed: false },
      ],
      created_at: new Date(Date.now() - 3 * 86400000).toISOString(),
      updated_at: new Date().toISOString(),
    },
    {
      id: 'task-102',
      user_id: '20000000-0000-0000-0000-000000000001',
      title: 'Revise Operating Systems Concurrency & Mutex Locks',
      description: 'Prepare notes on critical section problem, semaphores, deadlock avoidance (Banker’s algorithm) for Atria Semester Exams.',
      priority: 'urgent',
      status: 'todo',
      category: 'Academics',
      due_date: '2026-12-02',
      tags: ['OS', 'Concurrency', 'SemesterExam'],
      subtasks: [
        { id: 'st-5', title: 'Peterson’s Algorithm derivation', completed: false },
        { id: 'st-6', title: 'Dining Philosophers Problem', completed: false },
      ],
      created_at: new Date(Date.now() - 2 * 86400000).toISOString(),
      updated_at: new Date().toISOString(),
    },
    {
      id: 'task-103',
      user_id: '20000000-0000-0000-0000-000000000001',
      title: 'Submit Tailored Cloud Resume for Google SDE Referral',
      description: 'Assigned during 1-on-1 session with Priya Sharma. Highlight distributed systems lab projects and Docker CI/CD pipelines.',
      priority: 'high',
      status: 'review',
      category: 'Mentorship',
      due_date: '2026-12-01',
      tags: ['Google', 'Referral', 'Resume'],
      subtasks: [
        { id: 'st-7', title: 'Quantify metrics in bullet points (e.g. 40% latency reduction)', completed: true },
        { id: 'st-8', title: 'Run through Atria AI ATS Reviewer', completed: true },
      ],
      assigned_by_mentor_id: '10000000-0000-0000-0000-000000000001',
      mentor_name: 'Priya Sharma (Staff Eng @ Google)',
      created_at: new Date(Date.now() - 4 * 86400000).toISOString(),
      updated_at: new Date().toISOString(),
    },
    {
      id: 'task-104',
      user_id: '20000000-0000-0000-0000-000000000001',
      title: 'Architect Distributed Rate Limiter with Redis & Token Bucket',
      description: 'Built a multi-node API gateway with sliding window rate limiting in Go. Ready for system design portfolio review.',
      priority: 'medium',
      status: 'completed',
      category: 'Personal',
      due_date: '2026-11-20',
      tags: ['Go', 'Redis', 'SystemDesign'],
      subtasks: [
        { id: 'st-9', title: 'Implement Token Bucket algorithm', completed: true },
        { id: 'st-10', title: 'Benchmark with Apache JMeter 10k req/s', completed: true },
      ],
      created_at: new Date(Date.now() - 10 * 86400000).toISOString(),
      updated_at: new Date().toISOString(),
    },
  ],
  goals: [
    {
      id: 'goal-01',
      user_id: '20000000-0000-0000-0000-000000000001',
      title: 'Crack Google Cloud SDE-1 Summer 2026 Internship',
      description: 'Master core distributed systems, conquer LeetCode medium questions, and complete 3 mock interviews with Atria alumni.',
      timeframe: 'long_term',
      progress: 75,
      target_date: '2026-12-20',
      shared_with_mentor: true,
      status: 'active',
      milestones: [
        { id: 'm-1', title: 'Complete Blind 75 questions in C++/Go', completed: true },
        { id: 'm-2', title: 'Design URL Shortener & Distributed Cache architecture', completed: true },
        { id: 'm-3', title: 'Complete mock technical screen with Priya Sharma', completed: true },
        { id: 'm-4', title: 'Pass final onsite round & accept offer letter', completed: false },
      ],
      created_at: new Date(Date.now() - 30 * 86400000).toISOString(),
    },
    {
      id: 'goal-02',
      user_id: '20000000-0000-0000-0000-000000000001',
      title: 'Attain 1800+ Knight Rating on LeetCode Contests',
      description: 'Participate weekly in bi-weekly and Sunday contests to build speed and accuracy under strict time pressure.',
      timeframe: 'monthly',
      progress: 60,
      target_date: '2026-12-31',
      shared_with_mentor: false,
      status: 'active',
      milestones: [
        { id: 'm-5', title: 'Cross 1650 rating mark', completed: true },
        { id: 'm-6', title: 'Solve 3 questions consistently in under 45 mins', completed: true },
        { id: 'm-7', title: 'Cross 1800 rating threshold', completed: false },
      ],
      created_at: new Date(Date.now() - 20 * 86400000).toISOString(),
    },
  ],
  habits: [
    {
      id: 'habit-01',
      user_id: '20000000-0000-0000-0000-000000000001',
      title: 'Daily LeetCode Problem Solving',
      category: 'Algorithms',
      streak: 18,
      best_streak: 24,
      completion_history: {
        '2026-11-28': true,
        '2026-11-27': true,
        '2026-11-26': true,
        '2026-11-25': true,
        '2026-11-24': true,
        '2026-11-23': true,
        '2026-11-22': true,
        '2026-11-21': true,
        '2026-11-20': true,
        '2026-11-19': true,
        '2026-11-18': true,
        '2026-11-17': true,
      },
      created_at: new Date(Date.now() - 40 * 86400000).toISOString(),
    },
    {
      id: 'habit-02',
      user_id: '20000000-0000-0000-0000-000000000001',
      title: 'Read 1 Distributed Systems / AI Research Paper',
      category: 'Research',
      streak: 4,
      best_streak: 6,
      completion_history: {
        '2026-11-27': true,
        '2026-11-20': true,
        '2026-11-13': true,
        '2026-11-06': true,
      },
      created_at: new Date(Date.now() - 30 * 86400000).toISOString(),
    },
    {
      id: 'habit-03',
      user_id: '20000000-0000-0000-0000-000000000001',
      title: 'GitHub Commit on Open Source Portfolio',
      category: 'Coding',
      streak: 12,
      best_streak: 15,
      completion_history: {
        '2026-11-28': true,
        '2026-11-27': true,
        '2026-11-26': true,
        '2026-11-25': true,
        '2026-11-24': true,
      },
      created_at: new Date(Date.now() - 25 * 86400000).toISOString(),
    },
  ],
  focusSessions: [
    {
      id: 'fs-01',
      user_id: '20000000-0000-0000-0000-000000000001',
      duration_minutes: 25,
      session_type: 'pomodoro',
      task_title: 'LeetCode Graph Algorithms',
      completed_at: new Date(Date.now() - 2 * 3600000).toISOString(),
    },
    {
      id: 'fs-02',
      user_id: '20000000-0000-0000-0000-000000000001',
      duration_minutes: 25,
      session_type: 'pomodoro',
      task_title: 'System Design: Redis Caching Strategies',
      completed_at: new Date(Date.now() - 5 * 3600000).toISOString(),
    },
  ],
  notes: [
    {
      id: 'note-01',
      user_id: '20000000-0000-0000-0000-000000000001',
      folder_id: 'folder-system-design',
      title: 'System Design: Consistent Hashing & Distributed Caching',
      content: `# Consistent Hashing Deep Dive\n\n### Why it matters:\nIn standard hash modulo \`hash(key) % N\`, when a node is added or removed, almost **all** keys are remapped. With consistent hashing, only \`K / N\` keys are remapped!\n\n### Virtual Nodes:\n- Map each physical node to multiple virtual positions on the ring.\n- Prevents hotspots and guarantees even key distribution.\n\n### Production Checklist:\n1. Use MurmurHash3 or MD5 for ring placement.\n2. Handle replication by moving clockwise and selecting \`R\` distinct physical nodes.\n3. Implement heartbeat gossip protocol for node failure detection.`,
      tags: ['SystemDesign', 'DistributedSystems', 'Redis'],
      is_pinned: true,
      is_favorite: true,
      shared_with_mentor: true,
      created_at: new Date(Date.now() - 5 * 86400000).toISOString(),
      updated_at: new Date().toISOString(),
    },
    {
      id: 'note-02',
      user_id: '20000000-0000-0000-0000-000000000001',
      folder_id: 'folder-placement',
      title: 'Atria 2026 Campus Placement Blueprint & FAANG Cheatsheet',
      content: `# Atria SDE Placement Blueprint\n\n### Round 1: Online Assessment\n- 2 LeetCode Medium/Hard questions (Focus on DP, Graphs, Binary Search).\n- 20 CS fundamentals MCQs (OS, DBMS, Computer Networks).\n\n### Round 2: Technical Interview 1\n- Data structures: Trie, Heap, Monotonic Stack.\n- Clean, runnable code with space/time complexity analysis.\n\n### Round 3: System Design / Low Level Design\n- Design Parking Lot or Rate Limiter with OOP principles and SOLID design patterns.`,
      tags: ['Placement', 'Atria2026', 'Interview'],
      is_pinned: true,
      is_favorite: true,
      shared_with_mentor: false,
      created_at: new Date(Date.now() - 8 * 86400000).toISOString(),
      updated_at: new Date().toISOString(),
    },
  ],
  noteFolders: [
    { id: 'folder-system-design', user_id: '20000000-0000-0000-0000-000000000001', name: 'System Design & Cloud', color: '#6366f1', created_at: new Date().toISOString() },
    { id: 'folder-placement', user_id: '20000000-0000-0000-0000-000000000001', name: 'Placement & Interviews', color: '#10b981', created_at: new Date().toISOString() },
    { id: 'folder-academics', user_id: '20000000-0000-0000-0000-000000000001', name: 'Atria Semester Academics', color: '#f59e0b', created_at: new Date().toISOString() },
  ],
  dailyPlans: [],
  roadmaps: [
    {
      id: 'roadmap-01',
      user_id: '20000000-0000-0000-0000-000000000001',
      target_career: 'Software Development',
      current_skills: ['Data Structures', 'C++', 'Go', 'React', 'TypeScript'],
      estimated_duration_months: 6,
      created_at: new Date(Date.now() - 15 * 86400000).toISOString(),
      updated_at: new Date().toISOString(),
      milestones: [
        {
          id: 'rm-1',
          title: 'Phase 1: Advanced Algorithms & Data Structures Mastery',
          description: 'Master advanced graph algorithms, topological sorting, segment trees, and dynamic programming patterns.',
          duration_weeks: 4,
          required_skills: ['Graph Theory', 'Dynamic Programming', 'Complexity Analysis'],
          practical_projects: ['Build a Shortest Path Flight Network Visualizer'],
          recommended_resources: ['LeetCode Blind 75', 'NeetCode 150', 'Atria Competitive Coding Lab'],
          status: 'completed',
          mentor_review_notes: 'Great mastery of graph algorithms demonstrated in mock round.',
        },
        {
          id: 'rm-2',
          title: 'Phase 2: Distributed Systems & Backend Engineering',
          description: 'Deep dive into distributed consensus (Raft/Paxos), microservices architecture, and message queues (Kafka).',
          duration_weeks: 6,
          required_skills: ['Go', 'gRPC', 'PostgreSQL', 'Docker', 'Redis'],
          practical_projects: ['Distributed Key-Value Store with Raft replication in Go'],
          recommended_resources: ['MIT 6.824 Distributed Systems', 'Designing Data-Intensive Applications'],
          status: 'in_progress',
          mentor_review_notes: 'Focus on network partition edge cases and split-brain scenarios.',
        },
        {
          id: 'rm-3',
          title: 'Phase 3: High-Scale Cloud Architecture & DevOps CI/CD',
          description: 'Deploy containerized services to Kubernetes, set up Prometheus/Grafana monitoring, and optimize database indexing.',
          duration_weeks: 4,
          required_skills: ['Kubernetes', 'Cloud Spanner', 'Terraform', 'Prometheus'],
          practical_projects: ['End-to-End GitOps Microservices Pipeline on Google Cloud'],
          recommended_resources: ['Google Cloud Documentation', 'Kubernetes Up & Running'],
          status: 'locked',
        },
        {
          id: 'rm-4',
          title: 'Phase 4: FAANG Interview Sprint & Final Placement Rounds',
          description: 'Company-specific interview mock drills with Priya Sharma and David Kim covering behavioral & system design.',
          duration_weeks: 4,
          required_skills: ['System Design', 'Behavioral Leadership', 'Live Whiteboarding'],
          practical_projects: ['Full Mock Technical & Architectural Panel Presentations'],
          recommended_resources: ['Atria Career Cell Interview Bank', 'System Design Interview by Alex Xu'],
          status: 'locked',
        },
      ],
    },
  ],
  gamification: {
    '20000000-0000-0000-0000-000000000001': {
      user_id: '20000000-0000-0000-0000-000000000001',
      total_xp: 840,
      current_level: 4,
      learning_streak_days: 18,
      weekly_productivity_score: 88,
      badges_earned: ['top_mentor', 'faang_alum', 'super_responder', 'career_champion'],
    },
  },
  referrals: [
    {
      id: 'ref-01',
      student_id: '20000000-0000-0000-0000-000000000001',
      student_name: 'Aarav Mehta',
      student_email: 'aarav.mehta@atria.edu',
      mentor_id: '10000000-0000-0000-0000-000000000001',
      mentor_name: 'Priya Sharma',
      mentor_company: 'Google',
      job_title: 'Software Engineer, University Graduate 2026',
      job_req_id: 'GOOG-SWE-2026-IN',
      job_url: 'https://careers.google.com/jobs/results/12345',
      pitch: 'Ranked top 5% in Atria CSE with 400+ LeetCode problems solved, experience with distributed Go microservices, and active contributor to college open-source projects.',
      resume_url: 'https://atria.edu/students/aarav/resume.pdf',
      status: 'submitted_to_hr',
      feedback: 'Excellent resume metrics. Submitted directly through internal Google employee referral portal on Nov 24.',
      created_at: new Date(Date.now() - 6 * 86400000).toISOString(),
      updated_at: new Date(Date.now() - 2 * 86400000).toISOString(),
    },
    {
      id: 'ref-02',
      student_id: '20000000-0000-0000-0000-000000000001',
      student_name: 'Aarav Mehta',
      student_email: 'aarav.mehta@atria.edu',
      mentor_id: '10000000-0000-0000-0000-000000000002',
      mentor_name: 'David Kim',
      mentor_company: 'Microsoft',
      job_title: 'Cloud Solutions Engineer - Azure',
      job_req_id: 'MSFT-AZ-88392',
      job_url: 'https://careers.microsoft.com/us/en/job/88392',
      pitch: 'Certified in Azure Fundamentals (AZ-900) with hands-on Kubernetes orchestration project deployed during the Atria ASIP Capstone.',
      resume_url: 'https://atria.edu/students/aarav/resume.pdf',
      status: 'interview_scheduled',
      feedback: 'Recruiter reached out for initial screening round scheduled for this Thursday.',
      created_at: new Date(Date.now() - 12 * 86400000).toISOString(),
      updated_at: new Date(Date.now() - 1 * 86400000).toISOString(),
    },
    {
      id: 'ref-03',
      student_id: '20000000-0000-0000-0000-000000000001',
      student_name: 'Aarav Mehta',
      student_email: 'aarav.mehta@atria.edu',
      mentor_id: '10000000-0000-0000-0000-000000000003',
      mentor_name: 'Elena Rostova',
      mentor_company: 'Stripe',
      job_title: 'Backend Engineer - Global Financial Rails',
      job_req_id: 'STRIPE-BE-9021',
      job_url: 'https://stripe.com/jobs/9021',
      pitch: 'Deep interest in idempotent API design and low-latency transactional architectures, completed Stripe webhook payment microservice.',
      resume_url: 'https://atria.edu/students/aarav/resume.pdf',
      status: 'alumni_reviewed',
      feedback: 'Reviewed your repo. Please sharpen the unit test coverage on error handling before I forward to the engineering manager.',
      created_at: new Date(Date.now() - 3 * 86400000).toISOString(),
      updated_at: new Date().toISOString(),
    },
  ],
  projects: [
    {
      id: 'proj-01',
      student_id: '20000000-0000-0000-0000-000000000001',
      student_name: 'Aarav Mehta',
      student_department: 'Computer Science & Engineering',
      student_avatar: 'https://images.unsplash.com/photo-1535713875002-d1d0cf377fde?w=150',
      title: 'VortexKV: Distributed Raft Key-Value Store',
      tagline: 'High-throughput, distributed fault-tolerant database written in Go with Raft consensus and Prometheus metrics.',
      description: 'Engineered as part of the Atria ASIP Capstone. Implements log replication, leader election, and cluster membership changes with zero data loss under simulated network partitions.',
      category: 'Cloud & Systems',
      tags: ['Go', 'Raft Consensus', 'Distributed Systems', 'Docker', 'Prometheus'],
      github_url: 'https://github.com/atria-tech-vortex/vortex-kv',
      demo_url: 'https://vortex-kv-demo.atria.edu',
      upvotes: 42,
      upvoted_by: ['20000000-0000-0000-0000-000000000001', '10000000-0000-0000-0000-000000000001'],
      alumni_endorsed: true,
      endorsed_by: 'Priya Sharma (Senior SWE @ Google)',
      featured: true,
      created_at: new Date(Date.now() - 20 * 86400000).toISOString(),
    },
    {
      id: 'proj-02',
      student_id: '20000000-0000-0000-0000-000000000002',
      student_name: 'Kavya Rao',
      student_department: 'Data Science & Artificial Intelligence',
      student_avatar: 'https://images.unsplash.com/photo-1494790108377-be9c29b29330?w=150',
      title: 'NeuroVision: Edge AI Medical Imaging Diagnostic',
      tagline: 'Lightweight convolutional neural network detecting retinal pathologies with 98.4% validation accuracy on Edge TPUs.',
      description: 'Trained on 10,000+ anonymized fundus images. Deployed to low-power edge hardware to support rural clinics with instant offline diagnostic triage.',
      category: 'AI & ML',
      tags: ['PyTorch', 'Computer Vision', 'Edge TPU', 'FastAPI', 'ONNX'],
      github_url: 'https://github.com/atria-tech-vortex/neuro-vision',
      demo_url: 'https://neurovision.atria.edu',
      upvotes: 56,
      upvoted_by: ['20000000-0000-0000-0000-000000000001'],
      alumni_endorsed: true,
      endorsed_by: 'David Kim (Principal Architect @ Microsoft)',
      featured: true,
      created_at: new Date(Date.now() - 14 * 86400000).toISOString(),
    },
    {
      id: 'proj-03',
      student_id: '20000000-0000-0000-0000-000000000003',
      student_name: 'Rohan Gupta',
      student_department: 'Cybersecurity & Networks',
      student_avatar: 'https://images.unsplash.com/photo-1570295999919-56ceb5ecca61?w=150',
      title: 'SentinelGuard: Zero-Trust eBPF Security Monitor',
      tagline: 'Linux kernel runtime security auditing tool monitoring container syscalls with microsecond latency.',
      description: 'Leverages modern Linux eBPF probes to detect privilege escalation, suspicious network beacons, and unauthorized process injections in Kubernetes pods without agent overhead.',
      category: 'Cybersecurity',
      tags: ['C', 'eBPF', 'Rust', 'Linux Kernel', 'Kubernetes'],
      github_url: 'https://github.com/atria-tech-vortex/sentinel-guard',
      upvotes: 38,
      upvoted_by: [],
      alumni_endorsed: false,
      featured: false,
      created_at: new Date(Date.now() - 8 * 86400000).toISOString(),
    },
  ],
  startups: [
    {
      id: 'st-01',
      founder_id: '10000000-0000-0000-0000-000000000001',
      founder_name: 'Priya Sharma',
      founder_role: 'Atria Alum 2016 • Ex-Google Staff SWE',
      startup_name: 'KubePulse AI',
      tagline: 'Autonomous Kubernetes root-cause diagnostics & self-healing runtime agent for FinTech DevOps teams.',
      stage: 'Pre-Seed',
      domain: 'Cloud Infrastructure & AI',
      looking_for_roles: ['Founding ML Engineer', 'Frontend Lead (React/Three.js)'],
      equity_or_comp: '2% – 5% Founding Equity + Stipend',
      interested_user_ids: [],
      is_sample: true,
      created_at: new Date(Date.now() - 6 * 86400000).toISOString(),
    },
    {
      id: 'st-02',
      founder_id: '20000000-0000-0000-0000-000000000002',
      founder_name: 'Sophia Martinez',
      founder_role: 'Atria AI/ML Senior',
      startup_name: 'MedScribe Edge',
      tagline: 'Offline multilingual voice-to-FHIR clinical notes engine built for rural diagnostic centers in India.',
      stage: 'MVP',
      domain: 'HealthTech & Speech AI',
      looking_for_roles: ['Backend Systems Co-Founder (Go/Rust)', 'Growth & Partnerships Lead'],
      equity_or_comp: 'Co-Founder Equity Split (15%–25%)',
      interested_user_ids: [],
      is_sample: true,
      created_at: new Date(Date.now() - 3 * 86400000).toISOString(),
    },
  ],
  doubts: [
    {
      id: 'dbt-01',
      category: 'CGPA & Backlogs',
      question: 'My CGPA is 6.9 due to a tough 3rd semester, though I have 3 strong full-stack projects and 250 LeetCode solved. Can I still crack Tier-1 off-campus interviews or referrals?',
      upvotes: 29,
      is_resolved: true,
      is_sample: true,
      created_at: new Date(Date.now() - 5 * 86400000).toISOString(),
      answers: [
        {
          id: 'ans-01',
          mentor_id: '10000000-0000-0000-0000-000000000001',
          mentor_name: 'Priya Sharma',
          mentor_role: 'Staff SWE @ Google • Atria Alum',
          body: 'Yes! Once you get an off-campus referral or apply via startups/product companies, strong GitHub projects and DSA performance outweigh a 6.9 CGPA. Focus on getting 1-2 alumni referrals and showcasing deployed metrics.',
          upvotes: 18,
          created_at: new Date(Date.now() - 4 * 86400000).toISOString(),
        },
      ],
    },
    {
      id: 'dbt-02',
      category: 'Startup vs MNC',
      question: 'Should I accept a fast-paced seed-stage startup offer (higher learning, ₹14 LPA) or wait for a large service/MNC campus drive?',
      upvotes: 22,
      is_resolved: false,
      is_sample: true,
      created_at: new Date(Date.now() - 2 * 86400000).toISOString(),
      answers: [],
    },
  ],
  discussionRooms: [
    {
      id: 'room-sysdesign',
      slug: 'system-design',
      title: 'System Design & Distributed Backend',
      description: 'Deep dives on Kafka, Redis, consistent hashing, database sharding, and real-world postmortems.',
      topic: 'Architecture',
      member_count: 142,
    },
    {
      id: 'room-aiml',
      slug: 'ai-ml-research',
      title: 'AI/ML, RAG & Research Papers',
      description: 'Weekly paper breakdowns, LLM fine-tuning, vector search, and AI engineering internships.',
      topic: 'AI & Data',
      member_count: 118,
    },
    {
      id: 'room-placements',
      slug: 'placements-2026',
      title: 'Atria Placements & Referral Prep 2026',
      description: 'Share OA patterns, resume tear-downs, HR round experiences, and interview tips.',
      topic: 'Careers',
      member_count: 264,
    },
    {
      id: 'room-founders',
      slug: 'founders-club',
      title: 'Campus Startup Founders & Builders',
      description: 'Product launches, pitch deck reviews, hackathon team-ups, and YC/seed fundraising.',
      topic: 'Startups',
      member_count: 89,
    },
  ],
  discussionMessages: [
    {
      id: 'rmsg-1',
      room_id: 'room-sysdesign',
      sender_id: '10000000-0000-0000-0000-000000000001',
      sender_name: 'Priya Sharma',
      sender_role: 'Alumni Mentor • Google',
      body: 'Welcome to the System Design room! Drop any architecture bottlenecks or CAP theorem tradeoffs you are prepping for this week.',
      upvotes: 14,
      created_at: new Date(Date.now() - 3600_000 * 5).toISOString(),
    },
    {
      id: 'rmsg-2',
      room_id: 'room-placements',
      sender_id: '20000000-0000-0000-0000-000000000001',
      sender_name: 'Aarav Mehta',
      sender_role: 'Atria CSE 2026',
      body: 'Tip from yesterday’s mock OA: brush up on sliding window + monotonic stack questions. Two problems used deque optimization!',
      upvotes: 19,
      created_at: new Date(Date.now() - 3600_000 * 2).toISOString(),
    },
  ],
  meetingSummaries: [],
  skillExchanges: [
    {
      id: 'sx-01',
      creator_id: '20000000-0000-0000-0000-000000000001',
      creator_name: 'Aarav Mehta',
      creator_role: 'student',
      offering_skill: 'LangGraph, MCP Agents & Next.js 15 App Router',
      seeking_skill: 'Production Kubernetes & Distributed Tracing Review',
      description: 'Happy to run a hands-on 45-min workshop for alumni engineers wanting to wire MCP AI agents in exchange for architecture feedback on my capstone.',
      status: 'open',
      is_sample: true,
      created_at: new Date(Date.now() - 4 * 86400000).toISOString(),
    },
    {
      id: 'sx-02',
      creator_id: '10000000-0000-0000-0000-000000000001',
      creator_name: 'Priya Sharma',
      creator_role: 'mentor',
      offering_skill: 'Google L5/L6 System Design Coaching & Referral Review',
      seeking_skill: 'Modern PyTorch & Local VLM Quantization Workflows',
      description: 'Looking to pair with an Atria AI/ML student exploring edge vision-language models while coaching you through two mock design rounds.',
      status: 'open',
      is_sample: true,
      created_at: new Date(Date.now() - 2 * 86400000).toISOString(),
    },
  ],
  alumniStories: [
    {
      id: 'story-01',
      alumni_name: 'Priya Sharma',
      graduation_year: 2016,
      department: 'Computer Science & Engineering',
      current_role: 'Staff Software Engineer',
      current_company: 'Google',
      city: 'Bangalore / Mountain View',
      headline: 'From Atria Campus Labs to Leading Google Cloud Control Planes',
      avatar_path: 'https://images.unsplash.com/photo-1580489944761-15a19d654956?w=150',
      is_sample: true,
      milestones: [
        { year: '2016', role: 'B.E. CSE Graduate', company: 'Atria Institute of Technology', highlight: 'Built campus bus tracker & led coding club' },
        { year: '2017', role: 'SDE-1', company: 'Flipkart', highlight: 'Scaled checkout microservices for Big Billion Days' },
        { year: '2020', role: 'Senior SWE', company: 'Google Cloud', highlight: 'Architected multi-region GKE autoscaling pipelines' },
        { year: '2024', role: 'Staff Engineer', company: 'Google', highlight: 'Mentored 45+ Atria students into tier-1 product roles' },
      ],
    },
    {
      id: 'story-02',
      alumni_name: 'James Wilson',
      graduation_year: 2015,
      department: 'Mechanical & Mechatronics',
      current_role: 'Staff Robotics Engineer',
      current_company: 'Tesla Autopilot',
      city: 'Palo Alto, CA',
      headline: 'Pioneering Real-Time Edge Perception from Mechanical Foundations',
      avatar_path: 'https://images.unsplash.com/photo-1472099645785-5658abf4ff4e?w=150',
      is_sample: true,
      milestones: [
        { year: '2015', role: 'B.E. Mechatronics', company: 'Atria Institute of Technology', highlight: 'Won National Robotics Autonomous Rover Challenge' },
        { year: '2017', role: 'M.S. Robotics', company: 'Carnegie Mellon University', highlight: 'Published sensor-fusion localization research' },
        { year: '2022', role: 'Staff Robotics Engineer', company: 'Tesla', highlight: 'High-frequency C++ perception & embedded motion planning' },
      ],
    },
  ],
  onboardingPreferences: {},
  campusSquads: [],
  placementDrives: [],
  userPreferences: {},
  actionItems: [],
  contentReports: [],
  postBookmarks: {},
  postLikesByUser: {},
};

class DemoStore {
  private state: AppState;
  private listeners: (() => void)[] = [];
  private lastCloudSyncAt = 0;
  private activeSyncUserId?: string;

  private isLegacySeedId(id: string): boolean {
    return (
      id.startsWith('00000000-0000-0000-0000-0000000000') ||
      id.startsWith('10000000-0000-0000-0000-0000000000') ||
      id.startsWith('20000000-0000-0000-0000-0000000000') ||
      id.startsWith('70000000-0000-0000-0000-0000000000') ||
      id.startsWith('80000000-0000-0000-0000-0000000000') ||
      id.startsWith('99999999-0000-0000-0000-0000000000')
    );
  }

  private sanitizeProfiles(list: Profile[]): Profile[] {
    return (list || []).filter(
      (rp) =>
        Boolean(rp?.id) &&
        !this.isLegacySeedId(rp.id) &&
        !String(rp.email || '').endsWith('@alumni.atria.edu') &&
        !String(rp.email || '').includes('.archived.') &&
        (rp.account_status || 'active') === 'active'
    );
  }

  private pruneOrphansByActiveProfiles(allowedIds: Set<string>) {
    this.state.mentorProfiles = (this.state.mentorProfiles || []).filter(
      (m) => allowedIds.has(m.profile_id) && !this.isLegacySeedId(m.profile_id)
    );
    this.state.connections = (this.state.connections || []).filter(
      (c) => allowedIds.has(c.requester_id) && allowedIds.has(c.receiver_id)
    );
    this.state.conversations = (this.state.conversations || []).filter(
      (c) => allowedIds.has(c.student_id) && allowedIds.has(c.mentor_id)
    );
    const activeConvIds = new Set(this.state.conversations.map((c) => c.id));
    this.state.messages = (this.state.messages || []).filter((m) => activeConvIds.has(m.conversation_id));
    this.state.requests = (this.state.requests || []).filter(
      (r) => allowedIds.has(r.student_id) && allowedIds.has(r.mentor_id)
    );
    this.state.sessions = (this.state.sessions || []).filter(
      (s) => allowedIds.has(s.student_id) && allowedIds.has(s.mentor_id)
    );
  }

  constructor() {
    if (typeof localStorage !== 'undefined') {
      // Remove legacy caches so previous demo/old accounts and deleted pics are completely wiped
      localStorage.removeItem('alumniconnect_clean_state_v6');
      localStorage.removeItem('alumniconnect_live_state_v5');
      localStorage.removeItem('alumniconnect_demo_state_v4');
      localStorage.removeItem('alumniconnect_demo_state_v3');
      localStorage.removeItem('alumniconnect_db_mode');

      const saved = localStorage.getItem(STORAGE_KEY);
      if (saved) {
        try {
          const parsed = JSON.parse(saved);
          this.state = {
            ...EMPTY_STATE,
            ...parsed,
            credentials: parsed.credentials || [],
            onboardingPreferences: parsed.onboardingPreferences || {},
            skillEndorsements: parsed.skillEndorsements || {},
            gamification: parsed.gamification || {},
          };
          // Immediately remove archived/deleted/legacy contacts from cached snapshot
          if (!supabaseService.isConnected()) {
            this.state.profiles = this.state.profiles || [];
          } else {
            this.state.profiles = this.sanitizeProfiles(this.state.profiles);
            const allowedIds = new Set(this.state.profiles.map((p) => p.id));
            this.pruneOrphansByActiveProfiles(allowedIds);
          }
        } catch {
          this.state = JSON.parse(JSON.stringify(EMPTY_STATE));
        }
      } else {
        // Fresh clean slate: clear any stale active user session
        localStorage.removeItem('alumniconnect_active_user');
        if (typeof sessionStorage !== 'undefined') {
          sessionStorage.removeItem('alumniconnect_active_user');
        }
        this.state = JSON.parse(JSON.stringify(EMPTY_STATE));
        this.persist();
      }
    } else {
      this.state = JSON.parse(JSON.stringify(EMPTY_STATE));
    }

    // Auto-sync live records with Supabase on boot, tab focus, and real-time profile updates
    if (typeof window !== 'undefined' && supabaseService.isConnected()) {
      setTimeout(() => {
        void this.syncWithSupabase(this.activeSyncUserId);
      }, 250);

      window.addEventListener('focus', () => {
        void this.syncIfStale(this.activeSyncUserId, 8000);
      });
      document.addEventListener('visibilitychange', () => {
        if (document.visibilityState === 'visible') {
          void this.syncIfStale(this.activeSyncUserId, 8000);
        }
      });

      supabaseService.subscribeToProfileChanges(() => {
        void this.syncWithSupabase(this.activeSyncUserId);
      });
    }
  }

  private logAudit(actorId: string, action: string, entityType: string, metadata: Record<string, any>) {
    this.state.auditLogs.unshift({
      id: 'audit-' + Date.now(),
      actor_id: actorId,
      action,
      entity_type: entityType,
      metadata,
      created_at: new Date().toISOString(),
    });
  }

  private persist() {
    if (typeof localStorage !== 'undefined') {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(this.state));
    }
    this.listeners.forEach((l) => l());
  }

  public subscribe(listener: () => void) {
    this.listeners.push(listener);
    return () => {
      this.listeners = this.listeners.filter((l) => l !== listener);
    };
  }

  public getState(): AppState {
    return this.state;
  }

  public resetToDefault() {
    this.state = JSON.parse(JSON.stringify(INITIAL_STATE));
    if (typeof localStorage !== 'undefined') {
      localStorage.setItem('alumniconnect_db_mode', 'demo');
    }
    this.persist();
  }

  public resetToCleanSlate() {
    this.state = JSON.parse(JSON.stringify(EMPTY_STATE));
    if (typeof localStorage !== 'undefined') {
      localStorage.setItem('alumniconnect_db_mode', 'clean');
      localStorage.removeItem('alumniconnect_active_user');
    }
    if (typeof sessionStorage !== 'undefined') {
      sessionStorage.removeItem('alumniconnect_active_user');
    }
    this.persist();
  }

  public loadStarterSeed() {
    this.state = JSON.parse(JSON.stringify(INITIAL_STATE));
    if (typeof localStorage !== 'undefined') {
      localStorage.setItem('alumniconnect_db_mode', 'demo');
    }
    this.persist();
  }

  public isCleanSlate(): boolean {
    return this.state.profiles.length === 0;
  }

  public exportToJson(): string {
    return JSON.stringify(this.state, null, 2);
  }

  public importFromJson(jsonStr: string): boolean {
    try {
      const parsed = JSON.parse(jsonStr);
      if (Array.isArray(parsed.profiles) && Array.isArray(parsed.requests)) {
        if (!parsed.credentials) parsed.credentials = [];
        this.state = parsed;
        this.persist();
        return true;
      }
      return false;
    } catch {
      return false;
    }
  }

  // --- Real Authentication & OTP Subsystem ---

  public async registerUserWithOtp(data: {
    fullName: string;
    email: string;
    password: string;
    role: 'student' | 'mentor' | 'admin';
    department: string;
    graduationYear: number;
    company?: string;
    designation?: string;
    institution?: string;
  }): Promise<{ success: boolean; error?: string; otp?: string; userId?: string }> {
    const cleanEmail = data.email.trim().toLowerCase();

    // Check if email already registered
    const existing = this.state.credentials.find((c) => c.email.toLowerCase() === cleanEmail);
    if (existing) {
      return { success: false, error: 'An account with this email address already exists. Please log in.' };
    }

    const userId = crypto.randomUUID();
    const salt = 'alumniconnect_salt_' + Date.now();
    const passwordHash = await hashPassword(data.password, salt);
    const otp = generateSecureOtp();
    const otpExpiresAt = Date.now() + 5 * 60 * 1000; // 5 mins

    // 1. Create Profile
    const newProfile: Profile = {
      id: userId,
      full_name: data.fullName,
      email: cleanEmail,
      role: data.role,
      institution: data.institution || 'Atria Institute of Technology',
      department: data.department,
      graduation_year: data.graduationYear,
      avatar_path: `https://images.unsplash.com/photo-${1534528741775 + (this.state.profiles.length % 50)}?w=150`,
      headline:
        data.role === 'mentor'
          ? `${data.designation || 'Specialist'} @ ${data.company || 'Tech Leader'}`
          : data.role === 'admin'
          ? 'ASIP Administrator & Academic Coordinator'
          : `Student @ Atria (${data.department})`,
      bio: 'Enthusiastic member of the DreamConnect network.',
      profile_visibility: 'public',
      profile_completion: 75,
      account_status: 'active',
      created_at: new Date().toISOString(),
      updated_at: new Date().toISOString(),
    };
    this.state.profiles.push(newProfile);

    // 2. Create Mentor Profile if mentor
    if (data.role === 'mentor') {
      const newMentor: MentorProfile = {
        profile_id: userId,
        current_company: data.company || 'Industry Partner',
        designation: data.designation || 'Professional Mentor',
        industry: 'Software & Technology',
        years_of_experience: Math.max(1, new Date().getFullYear() - data.graduationYear),
        expertise: ['Career Guidance', 'System Architecture'],
        skills: ['Software Engineering', 'Leadership'],
        mentoring_topics: ['Resume Review', 'Mock Interviews', 'Career Guidance'],
        availability: {
          days: ['Tuesday', 'Thursday'],
          time_window: '18:00 - 20:00 UTC',
          mode: 'virtual',
        },
        maximum_active_mentees: 5,
        verification_status: 'pending', // Requires admin review
        average_rating: 0,
        total_reviews: 0,
        total_sessions_completed: 0,
        created_at: new Date().toISOString(),
        updated_at: new Date().toISOString(),
      };
      this.state.mentorProfiles.push(newMentor);
    }

    // 3. Create Credential Record
    const newCredential: AuthCredential = {
      userId,
      email: cleanEmail,
      passwordHash,
      salt,
      role: data.role,
      emailVerified: false,
      twoFactorEnabled: false,
      currentOtp: otp,
      otpExpiresAt,
      lastLoginAt: new Date().toISOString(),
    };
    this.state.credentials.push(newCredential);

    // 4. Audit Log
    this.logAudit(userId, 'USER_REGISTERED', 'profile', { email: cleanEmail, role: data.role });

    // 5. Dispatch OTP via Institutional Mailer
    void mailDispatcher.dispatchOtp(cleanEmail, otp, 'verification');

    // 6. Sync to Supabase Profiles if connected
    let newMentorProfileRecord: MentorProfile | undefined;
    if (data.role === 'mentor') {
      newMentorProfileRecord = this.state.mentorProfiles.find((m) => m.profile_id === userId);
    }
    if (supabaseService.isConnected()) {
      void supabaseService.upsertProfile(newProfile).then(() => {
        if (newMentorProfileRecord) {
          void supabaseService.upsertMentorProfile(newMentorProfileRecord);
        }
      });
    }

    this.persist();
    return { success: true, otp, userId };
  }

  public verifyUserOtp(email: string, otp: string): { success: boolean; error?: string; user?: Profile } {
    const cleanEmail = email.trim().toLowerCase();
    const cred = this.state.credentials.find((c) => c.email.toLowerCase() === cleanEmail);
    if (!cred) {
      return { success: false, error: 'Account not found for email verification.' };
    }

    if (!cred.currentOtp || cred.currentOtp !== otp.trim()) {
      return { success: false, error: 'Invalid verification code. Please check your OTP and try again.' };
    }

    if (cred.otpExpiresAt && Date.now() > cred.otpExpiresAt) {
      return { success: false, error: 'This verification code has expired. Please click Resend OTP.' };
    }

    // Mark verified & clear consumed OTP
    cred.emailVerified = true;
    cred.currentOtp = undefined;
    cred.otpExpiresAt = undefined;
    cred.lastLoginAt = new Date().toISOString();

    this.logAudit(cred.userId, 'EMAIL_VERIFIED', 'credential', { email: cleanEmail });
    this.persist();

    const user = this.getProfile(cred.userId);
    return { success: true, user };
  }

  public resendUserOtp(email: string): { success: boolean; error?: string; otp?: string } {
    const cleanEmail = email.trim().toLowerCase();
    const cred = this.state.credentials.find((c) => c.email.toLowerCase() === cleanEmail);
    if (!cred) {
      return { success: false, error: 'Account not found.' };
    }

    const otp = generateSecureOtp();
    cred.currentOtp = otp;
    cred.otpExpiresAt = Date.now() + 5 * 60 * 1000;

    void mailDispatcher.dispatchOtp(cleanEmail, otp, 'verification');
    this.persist();
    return { success: true, otp };
  }

  public async authenticate(
    email: string,
    password?: string,
    options?: { requireLoginOtp?: boolean }
  ): Promise<{
    success: boolean;
    error?: string;
    requiresOtp?: boolean;
    requires2fa?: boolean;
    user?: Profile;
    otp?: string;
  }> {
    const cleanEmail = email.trim().toLowerCase();
    let cred = this.state.credentials.find((c) => c.email.toLowerCase() === cleanEmail);

    if (!cred) {
      return { success: false, error: 'No registered account found with this email. Please sign up first.' };
    }

    // Always verify password hash (empty/undefined password cannot bypass authentication)
    if (!password) {
      return { success: false, error: 'Password is required to sign in.' };
    }
    const hashed = await hashPassword(password, cred.salt);
    if (hashed !== cred.passwordHash) {
      return { success: false, error: 'Incorrect password. Please try again.' };
    }

    // Check if email requires initial verification
    if (!cred.emailVerified) {
      const otp = generateSecureOtp();
      cred.currentOtp = otp;
      cred.otpExpiresAt = Date.now() + 5 * 60 * 1000;
      void mailDispatcher.dispatchOtp(cleanEmail, otp, 'verification');
      this.persist();
      return { success: false, requiresOtp: true, error: 'Please verify your email address to continue.', otp };
    }

    // Enforce OTP challenge for interactive UI logins or when 2FA is enabled
    if (options?.requireLoginOtp || cred.twoFactorEnabled) {
      const otp = generateSecureOtp();
      cred.currentOtp = otp;
      cred.otpExpiresAt = Date.now() + 5 * 60 * 1000;
      void mailDispatcher.dispatchOtp(cleanEmail, otp, 'two_factor');
      this.persist();
      return { success: false, requiresOtp: true, requires2fa: true, otp };
    }

    cred.lastLoginAt = new Date().toISOString();
    this.logAudit(cred.userId, 'USER_LOGIN', 'session', { email: cleanEmail });
    this.persist();

    const user = this.getProfile(cred.userId);
    return { success: true, user };
  }

  public requestPasswordResetOtp(email: string): { success: boolean; error?: string; otp?: string } {
    const cleanEmail = email.trim().toLowerCase();
    const cred = this.state.credentials.find((c) => c.email.toLowerCase() === cleanEmail);
    if (!cred) {
      return { success: false, error: 'No account associated with this email address.' };
    }

    const otp = generateSecureOtp();
    cred.currentOtp = otp;
    cred.otpExpiresAt = Date.now() + 5 * 60 * 1000;

    void mailDispatcher.dispatchOtp(cleanEmail, otp, 'password_reset');
    this.persist();
    return { success: true, otp };
  }

  public async resetPasswordWithOtp(
    email: string,
    otp: string,
    newPassword: string
  ): Promise<{ success: boolean; error?: string }> {
    const cleanEmail = email.trim().toLowerCase();
    const cred = this.state.credentials.find((c) => c.email.toLowerCase() === cleanEmail);
    if (!cred) {
      return { success: false, error: 'Account not found.' };
    }

    if (!cred.currentOtp || cred.currentOtp !== otp.trim()) {
      return { success: false, error: 'Incorrect verification code. Please check your OTP and try again.' };
    }

    if (cred.otpExpiresAt && Date.now() > cred.otpExpiresAt) {
      return { success: false, error: 'Verification code has expired. Please request a new one.' };
    }

    const passwordHash = await hashPassword(newPassword, cred.salt);
    cred.passwordHash = passwordHash;
    cred.currentOtp = undefined;
    cred.otpExpiresAt = undefined;
    cred.emailVerified = true;

    this.logAudit(cred.userId, 'PASSWORD_RESET', 'credential', { email: cleanEmail });
    this.persist();
    return { success: true };
  }

  // --- Admin User Provisioning ---
  public async provisionUserByAdmin(data: {
    fullName: string;
    email: string;
    password: string;
    role: UserRole;
    department: string;
    graduationYear: number;
    company?: string;
    designation?: string;
  }): Promise<{ success: boolean; user?: Profile; error?: string }> {
    const cleanEmail = data.email.trim().toLowerCase();
    if (this.state.credentials.some((c) => c.email.toLowerCase() === cleanEmail)) {
      return { success: false, error: 'A user with this email address already exists.' };
    }

    const userId = crypto.randomUUID();
    const salt = 'alumniconnect_salt_' + Date.now();
    const passwordHash = await hashPassword(data.password, salt);

    const newProfile: Profile = {
      id: userId,
      full_name: data.fullName,
      email: cleanEmail,
      role: data.role,
      institution: 'Atria Institute of Technology',
      department: data.department,
      graduation_year: data.graduationYear,
      avatar_path: 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=150',
      headline:
        data.role === 'mentor'
          ? `${data.designation || 'Specialist'} @ ${data.company || 'Tech Leader'}`
          : data.role === 'admin'
          ? 'ASIP Administrator & Coordinator'
          : `Student @ Atria (${data.department})`,
      bio: 'Provisioned institutional account.',
      profile_visibility: 'public',
      profile_completion: 80,
      account_status: 'active',
      created_at: new Date().toISOString(),
      updated_at: new Date().toISOString(),
    };
    this.state.profiles.push(newProfile);

    if (data.role === 'mentor') {
      const newMentor: MentorProfile = {
        profile_id: userId,
        current_company: data.company || 'Tech Co',
        designation: data.designation || 'Specialist',
        industry: 'Software & Technology',
        years_of_experience: 3,
        expertise: ['Career Guidance'],
        skills: ['Engineering'],
        mentoring_topics: ['Career Advice', 'Mock Interviews'],
        availability: {
          days: ['Monday', 'Wednesday'],
          time_window: '17:00 - 19:00 UTC',
          mode: 'virtual',
        },
        maximum_active_mentees: 4,
        verification_status: 'approved', // Pre-approved by admin
        average_rating: 5.0,
        total_reviews: 0,
        total_sessions_completed: 0,
        created_at: new Date().toISOString(),
        updated_at: new Date().toISOString(),
      };
      this.state.mentorProfiles.push(newMentor);
    }

    const newCredential: AuthCredential = {
      userId,
      email: cleanEmail,
      passwordHash,
      salt,
      role: data.role,
      emailVerified: true,
      twoFactorEnabled: false,
      lastLoginAt: new Date().toISOString(),
    };
    this.state.credentials.push(newCredential);

    if (supabaseService.isConnected()) {
      const mentorRecord = data.role === 'mentor'
        ? this.state.mentorProfiles.find((m) => m.profile_id === userId)
        : undefined;
      void supabaseService.upsertProfile(newProfile).then(() => {
        if (mentorRecord) {
          void supabaseService.upsertMentorProfile(mentorRecord);
        }
      });
    }

    this.logAudit('admin', 'ADMIN_PROVISION_USER', 'user', { targetEmail: cleanEmail, role: data.role });
    this.persist();
    return { success: true, user: newProfile };
  }

  public deleteUser(userId: string) {
    this.state.profiles = this.state.profiles.filter((p) => p.id !== userId);
    this.state.mentorProfiles = this.state.mentorProfiles.filter((m) => m.profile_id !== userId);
    this.state.credentials = this.state.credentials.filter((c) => c.userId !== userId);
    this.state.connections = (this.state.connections || []).filter(
      (c) => c.requester_id !== userId && c.receiver_id !== userId
    );
    const removedConvIds = new Set(
      this.state.conversations
        .filter((c) => c.student_id === userId || c.mentor_id === userId)
        .map((c) => c.id)
    );
    this.state.conversations = this.state.conversations.filter((c) => !removedConvIds.has(c.id));
    this.state.messages = this.state.messages.filter(
      (m) => !removedConvIds.has(m.conversation_id) && m.sender_id !== userId
    );
    this.state.requests = this.state.requests.filter((r) => r.student_id !== userId && r.mentor_id !== userId);
    this.state.sessions = this.state.sessions.filter((s) => s.student_id !== userId && s.mentor_id !== userId);
    this.state.notifications = this.state.notifications.filter((n) => n.recipient_id !== userId);
    void supabaseService.deleteUser(userId);
    this.logAudit('admin', 'DELETE_USER', 'user', { deletedUserId: userId });
    this.persist();
  }

  public async changeUserPassword(
    userId: string,
    newPassword: string
  ): Promise<{ success: boolean; error?: string }> {
    if (!newPassword || newPassword.length < 6) {
      return { success: false, error: 'Password must be at least 6 characters long.' };
    }
    const cred = this.state.credentials.find((c) => c.userId === userId);
    if (!cred) {
      const profile = this.getProfile(userId);
      if (!profile || !profile.email) {
        return { success: false, error: 'User credential record not found.' };
      }
      const salt = 'alumniconnect_salt_' + Date.now();
      const passwordHash = await hashPassword(newPassword, salt);
      this.state.credentials.push({
        userId,
        email: profile.email.toLowerCase(),
        passwordHash,
        salt,
        role: profile.role,
        emailVerified: true,
        twoFactorEnabled: false,
      });
    } else {
      cred.passwordHash = await hashPassword(newPassword, cred.salt);
    }
    this.logAudit(userId, 'PASSWORD_CHANGED', 'credential', { userId });
    this.persist();
    return { success: true };
  }

  public addMenteeDirect(mentorId: string, studentId: string, topic = '1:1 Mentorship Program') {
    const existing = this.state.requests.find(
      (r) => r.mentor_id === mentorId && r.student_id === studentId && r.status === 'accepted'
    );
    if (existing) return existing;
    const req: MentorshipRequest = {
      id: crypto.randomUUID(),
      student_id: studentId,
      mentor_id: mentorId,
      topic,
      description: 'Added directly to mentor cohort by Verified Alumni Mentor.',
      preferred_start_at: new Date().toISOString(),
      status: 'accepted',
      mentor_response: 'Welcome to the mentorship cohort!',
      created_at: new Date().toISOString(),
      updated_at: new Date().toISOString(),
    };
    this.state.requests.unshift(req);
    void supabaseService.upsertMentorshipRequest(req);
    this.getOrCreateConversation(studentId, mentorId);
    const mentor = this.getProfile(mentorId);
    this.addNotification({
      recipient_id: studentId,
      type: 'system',
      title: 'Added to Mentorship Cohort',
      body: `${mentor?.full_name || 'An Alumni Mentor'} added you to "${topic}".`,
    });
    this.persist();
    return req;
  }

  public removeMenteeDirect(mentorId: string, studentId: string) {
    let removed = false;
    this.state.requests.forEach((r) => {
      if (r.mentor_id === mentorId && r.student_id === studentId && (r.status === 'accepted' || r.status === 'pending')) {
        r.status = 'cancelled';
        r.updated_at = new Date().toISOString();
        void supabaseService.upsertMentorshipRequest(r);
        removed = true;
      }
    });
    if (removed) {
      const mentor = this.getProfile(mentorId);
      this.addNotification({
        recipient_id: studentId,
        type: 'system',
        title: 'Mentorship Cohort Update',
        body: `${mentor?.full_name || 'Your mentor'} updated your cohort enrollment.`,
      });
      this.persist();
    }
    return removed;
  }

  // --- Profile CRUD ---
  public getProfile(id: string): Profile | undefined {
    return this.state.profiles.find((p) => p.id === id);
  }

  public getMentorProfile(profileId: string): MentorProfile | undefined {
    return this.state.mentorProfiles.find((m) => m.profile_id === profileId);
  }

  public updateProfile(id: string, updates: Partial<Profile>) {
    const localUpdates: Partial<Profile> = { ...updates };
    if ('avatar_path' in localUpdates && !localUpdates.avatar_path) {
      localUpdates.avatar_path = undefined;
    }
    this.state.profiles = this.state.profiles.map((p) =>
      p.id === id ? { ...p, ...localUpdates, updated_at: new Date().toISOString() } : p
    );
    void supabaseService.updateProfile(id, updates);
    this.persist();
  }

  public updateMentorProfile(profileId: string, updates: Partial<MentorProfile>) {
    let updatedMentor: MentorProfile | undefined;
    this.state.mentorProfiles = this.state.mentorProfiles.map((m) => {
      if (m.profile_id === profileId) {
        updatedMentor = { ...m, ...updates, updated_at: new Date().toISOString() };
        return updatedMentor;
      }
      return m;
    });
    if (updatedMentor) {
      void supabaseService.upsertMentorProfile(updatedMentor);
    }
    this.persist();
  }

  // --- Mentorship Requests & Sessions ---
  public createRequest(data: Omit<MentorshipRequest, 'id' | 'created_at' | 'updated_at' | 'status'>) {
    const newReq: MentorshipRequest = {
      ...data,
      id: crypto.randomUUID(),
      status: 'pending',
      created_at: new Date().toISOString(),
      updated_at: new Date().toISOString(),
    };
    this.state.requests.unshift(newReq);
    void supabaseService.upsertMentorshipRequest(newReq);

    // Create notification for mentor
    const student = this.getProfile(data.student_id);
    this.addNotification({
      recipient_id: data.mentor_id,
      type: 'request_received',
      title: 'New Mentorship Request! 📬',
      body: `${student?.full_name || 'A student'} requested mentorship on: ${data.topic}`,
      related_entity_type: 'mentorship_request',
      related_entity_id: newReq.id,
    });

    this.persist();
    return newReq;
  }

  public acceptRequest(requestId: string, mentorResponse?: string) {
    const req = this.state.requests.find((r) => r.id === requestId);
    if (!req) return null;

    req.status = 'accepted';
    req.mentor_response = mentorResponse;
    req.updated_at = new Date().toISOString();
    void supabaseService.upsertMentorshipRequest(req);

    // Auto create conversation
    let conv = this.state.conversations.find((c) => c.mentorship_request_id === requestId);
    if (!conv) {
      conv = {
        id: crypto.randomUUID(),
        mentorship_request_id: requestId,
        student_id: req.student_id,
        mentor_id: req.mentor_id,
        last_message_at: new Date().toISOString(),
        created_at: new Date().toISOString(),
      };
      this.state.conversations.push(conv);
      void supabaseService.upsertConversation(conv);
    }

    // Notify student
    this.addNotification({
      recipient_id: req.student_id,
      type: 'request_accepted',
      title: 'Mentorship Request Accepted! 🎉',
      body: 'Your mentorship request has been accepted. You can now coordinate session times and message your mentor.',
      related_entity_type: 'mentorship_request',
      related_entity_id: requestId,
    });

    this.persist();
    return req;
  }

  public declineRequest(requestId: string, reason?: string) {
    const req = this.state.requests.find((r) => r.id === requestId);
    if (!req) return null;

    req.status = 'declined';
    req.mentor_response = reason || 'Declined by mentor';
    req.updated_at = new Date().toISOString();
    void supabaseService.upsertMentorshipRequest(req);

    this.addNotification({
      recipient_id: req.student_id,
      type: 'request_declined',
      title: 'Mentorship Request Update',
      body: `Mentor was unable to accept your request: ${reason || 'Schedule full.'}`,
      related_entity_type: 'mentorship_request',
      related_entity_id: requestId,
    });

    this.persist();
    return req;
  }

  public cancelRequest(requestId: string) {
    const req = this.state.requests.find((r) => r.id === requestId);
    if (!req) return null;
    req.status = 'cancelled';
    req.updated_at = new Date().toISOString();
    void supabaseService.upsertMentorshipRequest(req);
    this.persist();
    return req;
  }

  public scheduleSession(data: {
    request_id: string;
    student_id: string;
    mentor_id: string;
    title: string;
    start_at: string;
    end_at: string;
    meeting_method: 'google_meet' | 'zoom' | 'teams' | 'in_person' | 'other';
    meeting_url?: string;
    location_description?: string;
  }) {
    // Conflict check
    const conflict = this.state.sessions.some(
      (s) =>
        s.mentor_id === data.mentor_id &&
        s.status === 'scheduled' &&
        new Date(s.start_at) < new Date(data.end_at) &&
        new Date(s.end_at) > new Date(data.start_at)
    );
    if (conflict) {
      throw new Error('This time slot conflicts with an existing confirmed session.');
    }

    const session: MentorshipSession = {
      ...data,
      id: crypto.randomUUID(),
      timezone: 'UTC',
      status: 'scheduled',
      created_at: new Date().toISOString(),
      updated_at: new Date().toISOString(),
    };
    this.state.sessions.push(session);
    void supabaseService.upsertMentorshipSession(session);

    this.addNotification({
      recipient_id: data.student_id,
      type: 'session_scheduled',
      title: 'Mentorship Session Confirmed! 📅',
      body: `Your mentor scheduled: ${data.title} on ${new Date(data.start_at).toLocaleDateString()}`,
      related_entity_type: 'mentorship_session',
      related_entity_id: session.id,
    });

    this.persist();
    return session;
  }

  public completeSession(sessionId: string) {
    const sess = this.state.sessions.find((s) => s.id === sessionId);
    if (!sess) return null;

    sess.status = 'completed';
    sess.completed_at = new Date().toISOString();
    sess.updated_at = new Date().toISOString();
    void supabaseService.upsertMentorshipSession(sess);

    // Mark request completed
    const req = this.state.requests.find((r) => r.id === sess.request_id);
    if (req) {
      req.status = 'completed';
      void supabaseService.upsertMentorshipRequest(req);
    }

    // Increment mentor stats
    const mentor = this.state.mentorProfiles.find((m) => m.profile_id === sess.mentor_id);
    if (mentor) {
      mentor.total_sessions_completed += 1;
      void supabaseService.upsertMentorProfile(mentor);
    }

    // Notify student for feedback
    this.addNotification({
      recipient_id: sess.student_id,
      type: 'feedback_received',
      title: 'How was your session? ⭐',
      body: 'Your session has finished. Please leave a rating and brief review for your mentor!',
      related_entity_type: 'mentorship_session',
      related_entity_id: sessionId,
    });

    this.persist();
    return sess;
  }

  public cancelSession(sessionId: string, reason?: string) {
    const sess = this.state.sessions.find((s) => s.id === sessionId);
    if (!sess) return null;
    sess.status = 'cancelled';
    sess.cancellation_reason = reason || 'Cancelled';
    sess.updated_at = new Date().toISOString();
    void supabaseService.upsertMentorshipSession(sess);
    this.addNotification({
      recipient_id: sess.student_id,
      type: 'session_cancelled',
      title: 'Mentorship Session Cancelled',
      body: `Session "${sess.title}" was cancelled${reason ? `: ${reason}` : '.'}`,
      related_entity_type: 'mentorship_session',
      related_entity_id: sessionId,
    });
    this.persist();
    return sess;
  }

  public submitFeedback(sessionId: string, studentId: string, rating: number, review: string) {
    const sess = this.state.sessions.find((s) => s.id === sessionId);
    if (!sess) throw new Error('Session not found');

    const existing = this.state.feedback.find((f) => f.session_id === sessionId);
    if (existing) throw new Error('Feedback has already been submitted for this session.');

    const fb: FeedbackItem = {
      id: crypto.randomUUID(),
      session_id: sessionId,
      student_id: studentId,
      mentor_id: sess.mentor_id,
      rating,
      review,
      moderation_status: 'approved',
      created_at: new Date().toISOString(),
    };
    this.state.feedback.push(fb);
    void supabaseService.upsertFeedback(fb);

    // Recalculate average rating
    const mentorReviews = this.state.feedback.filter(
      (f) => f.mentor_id === sess.mentor_id && f.moderation_status === 'approved'
    );
    const avg = mentorReviews.reduce((sum, r) => sum + r.rating, 0) / mentorReviews.length;
    const mentor = this.state.mentorProfiles.find((m) => m.profile_id === sess.mentor_id);
    if (mentor) {
      mentor.average_rating = Number(avg.toFixed(2));
      mentor.total_reviews = mentorReviews.length;
    }

    this.persist();
    return fb;
  }

  // --- Messages ---
  private buildDeterministicPairId(prefix: string, userA: string, userB: string): string {
    const [a, b] = [userA, userB].sort();
    const input = `${prefix}:${a}:${b}`;
    let h1 = 0xdeadbeef;
    let h2 = 0x41c6ce57;
    let h3 = 0x9e3779b9;
    let h4 = 0x85ebca6b;
    for (let i = 0; i < input.length; i++) {
      const ch = input.charCodeAt(i);
      h1 = Math.imul(h1 ^ ch, 2654435761) >>> 0;
      h2 = Math.imul(h2 ^ ch, 1597334677) >>> 0;
      h3 = Math.imul(h3 ^ (ch * 31), 2246822519) >>> 0;
      h4 = Math.imul(h4 ^ (ch * 17), 3266489917) >>> 0;
    }
    const hex = (n: number) => n.toString(16).padStart(8, '0');
    const s1 = hex(h1);
    const s2 = hex(h2);
    const s3 = hex(h3);
    const s4 = hex(h4);
    return `${s1}-${s2.slice(0, 4)}-4${s2.slice(5, 8)}-a${s3.slice(1, 4)}-${s3.slice(4, 8)}${s4}`;
  }

  private buildDeterministicDirectConvId(userA: string, userB: string): string {
    return this.buildDeterministicPairId('dreamconnect-dm', userA, userB);
  }

  public getOrCreateConversation(studentId: string, mentorId: string): Conversation {
    const existing = this.state.conversations.find(
      (c) =>
        (c.student_id === studentId && c.mentor_id === mentorId) ||
        (c.student_id === mentorId && c.mentor_id === studentId)
    );
    if (existing) {
      return existing;
    }
    const newConv: Conversation = {
      id: this.buildDeterministicDirectConvId(studentId, mentorId),
      mentorship_request_id: '',
      student_id: studentId,
      mentor_id: mentorId,
      created_at: new Date().toISOString(),
      last_message_at: new Date().toISOString(),
    };
    this.state.conversations.push(newConv);
    void supabaseService.upsertConversation(newConv);
    this.persist();
    return newConv;
  }

  public receiveExternalMessage(raw: any): Message | null {
    if (!raw || !raw.conversation_id || !raw.sender_id) return null;
    const bodyText = String(raw.body ?? raw.content ?? '').trim();
    if (!bodyText) return null;
    const msgId = String(raw.id || `msg-${Date.now()}`);
    if (this.state.messages.some((m) => m.id === msgId)) {
      return null;
    }

    const msg: Message = {
      id: msgId,
      conversation_id: raw.conversation_id,
      sender_id: raw.sender_id,
      body: bodyText,
      read_at: raw.read_at,
      created_at: raw.created_at || new Date().toISOString(),
    };

    if (
      raw.conversation &&
      !this.state.conversations.some((c) => c.id === raw.conversation.id)
    ) {
      this.state.conversations.unshift({
        id: raw.conversation.id,
        mentorship_request_id: raw.conversation.mentorship_request_id || '',
        student_id: raw.conversation.student_id,
        mentor_id: raw.conversation.mentor_id,
        last_message_at: msg.created_at,
        created_at: raw.conversation.created_at || msg.created_at,
      });
    } else if (!this.state.conversations.some((c) => c.id === raw.conversation_id) && raw.recipient_id) {
      this.state.conversations.unshift({
        id: raw.conversation_id,
        mentorship_request_id: '',
        student_id: raw.sender_id,
        mentor_id: raw.recipient_id,
        last_message_at: msg.created_at,
        created_at: msg.created_at,
      });
    }

    const conv = this.state.conversations.find((c) => c.id === raw.conversation_id);
    if (conv) {
      conv.last_message_at = msg.created_at;
    }

    this.state.messages.push(msg);
    this.state.messages.sort((a, b) => a.created_at.localeCompare(b.created_at));
    this.persist();
    return msg;
  }

  public async syncConversationMessages(conversationId: string) {
    if (!supabaseService.isConnected()) return;
    const remoteMsgs = await supabaseService.getMessages(conversationId);
    if (remoteMsgs.length > 0) {
      this.state.messages = this.mergeById(this.state.messages, remoteMsgs);
      this.state.messages.sort((a, b) => a.created_at.localeCompare(b.created_at));
      this.persist();
    }
  }

  public sendMessage(conversationId: string, senderId: string, body: string) {
    const msg: Message = {
      id: crypto.randomUUID(),
      conversation_id: conversationId,
      sender_id: senderId,
      body,
      created_at: new Date().toISOString(),
    };
    this.state.messages.push(msg);

    const conv = this.state.conversations.find((c) => c.id === conversationId);
    if (conv) {
      conv.last_message_at = msg.created_at;
      const recipientId = conv.student_id === senderId ? conv.mentor_id : conv.student_id;
      const sender = this.getProfile(senderId);
      this.addNotification({
        recipient_id: recipientId,
        type: 'new_message',
        title: `Message from ${sender?.full_name || 'Network Peer'}`,
        body: body.length > 60 ? body.slice(0, 57) + '...' : body,
        related_entity_type: 'conversation',
        related_entity_id: conversationId,
      });

      // Ensure conversation exists in Supabase BEFORE inserting message + broadcast live
      void supabaseService.sendMessage({
        id: msg.id,
        conversation_id: conversationId,
        sender_id: senderId,
        recipient_id: recipientId,
        content: body,
        created_at: msg.created_at,
        conversation: conv,
      });
    }

    this.persist();
    return msg;
  }

  // --- Opportunities ---
  public addOpportunity(data: Omit<Opportunity, 'id' | 'created_at' | 'updated_at'>) {
    const opp: Opportunity = {
      ...data,
      id: crypto.randomUUID(),
      created_at: new Date().toISOString(),
      updated_at: new Date().toISOString(),
    };
    this.state.opportunities.unshift(opp);
    this.persist();

    // Sync to Supabase in background
    void supabaseService.createOpportunity({
      id: opp.id,
      title: data.title,
      company: data.company,
      description: data.description,
      opportunity_type: data.opportunity_type,
      location: data.location,
      work_mode: data.work_mode,
      required_skills: data.required_skills,
      application_url: data.application_url,
      posted_by: data.posted_by || '',
      moderation_status: data.moderation_status || 'approved',
    });

    return opp;
  }

  public updateOpportunityStatus(id: string, status: Opportunity['moderation_status']) {
    const opp = this.state.opportunities.find((o) => o.id === id);
    if (opp) {
      opp.moderation_status = status;
      opp.updated_at = new Date().toISOString();
      void supabaseService.updateOpportunityStatus(id, status);
      this.persist();
    }
    return opp;
  }

  public toggleSaveOpportunity(userId: string, oppId: string) {
    const exists = this.state.savedOpportunities.includes(oppId);
    if (exists) {
      this.state.savedOpportunities = this.state.savedOpportunities.filter((id) => id !== oppId);
    } else {
      this.state.savedOpportunities.push(oppId);
    }
    this.persist();
    return !exists;
  }

  // ============================================================================
  // Job & Internship Application Pipeline Tracker (Kanban CRM)
  // ============================================================================
  public getApplications(userId: string): JobApplicationTracker[] {
    if (!this.state.applications) this.state.applications = [];
    return this.state.applications.filter((a) => a.user_id === userId);
  }

  public addApplication(data: {
    user_id: string;
    company: string;
    position: string;
    stage: ApplicationStage;
    opportunity_id?: string;
    location?: string;
    salary?: string;
    notes?: string;
    applied_date?: string;
    interview_date?: string;
  }): JobApplicationTracker {
    if (!this.state.applications) this.state.applications = [];
    const newApp: JobApplicationTracker = {
      id: crypto.randomUUID(),
      user_id: data.user_id,
      opportunity_id: data.opportunity_id,
      company: data.company,
      position: data.position,
      stage: data.stage,
      location: data.location || 'Remote',
      salary: data.salary,
      notes: data.notes,
      applied_date: data.applied_date || new Date().toISOString().slice(0, 10),
      interview_date: data.interview_date,
      created_at: new Date().toISOString(),
      updated_at: new Date().toISOString(),
    };
    this.state.applications.unshift(newApp);
    void supabaseService.upsertApplication(newApp);
    this.persist();
    return newApp;
  }

  public updateApplicationStage(id: string, stage: ApplicationStage) {
    if (!this.state.applications) return;
    const app = this.state.applications.find((a) => a.id === id);
    if (app) {
      app.stage = stage;
      app.updated_at = new Date().toISOString();
      void supabaseService.upsertApplication(app);
      this.persist();
    }
  }

  public updateApplicationNotes(id: string, notes: string) {
    if (!this.state.applications) return;
    const app = this.state.applications.find((a) => a.id === id);
    if (app) {
      app.notes = notes;
      app.updated_at = new Date().toISOString();
      void supabaseService.upsertApplication(app);
      this.persist();
    }
  }

  public deleteApplication(id: string) {
    if (!this.state.applications) return;
    this.state.applications = this.state.applications.filter((a) => a.id !== id);
    void supabaseService.deleteApplication(id);
    this.persist();
  }

  public toggleSaveMentor(studentId: string, mentorId: string) {
    const exists = this.state.savedMentors.includes(mentorId);
    if (exists) {
      this.state.savedMentors = this.state.savedMentors.filter((id) => id !== mentorId);
    } else {
      this.state.savedMentors.push(mentorId);
    }
    this.persist();
    return !exists;
  }

  // --- Events & Programs ---
  public createEvent(
    data: Omit<EventItem, 'id' | 'registered_count' | 'created_at' | 'updated_at' | 'status' | 'capacity'> & { capacity?: number }
  ): EventItem {
    const newEvt: EventItem = {
      ...data,
      id: crypto.randomUUID(),
      capacity: data.capacity ?? 100,
      status: 'published',
      registered_count: 0,
      created_at: new Date().toISOString(),
      updated_at: new Date().toISOString(),
    };
    this.state.events.unshift(newEvt);
    void supabaseService.upsertEvent(newEvt);
    const organizer = data.organizer_id ? this.getProfile(data.organizer_id) : undefined;
    // Notify all registered students about the new mentor/admin program
    this.state.profiles
      .filter((p) => p.role === 'student')
      .forEach((student) => {
        this.addNotification({
          recipient_id: student.id,
          type: 'system',
          title: `New Program: ${newEvt.title}`,
          body: `${organizer?.full_name || 'Mentor'} published "${newEvt.title}" (${newEvt.category}).`,
          related_entity_type: 'event',
          related_entity_id: newEvt.id,
        });
      });
    this.persist();
    return newEvt;
  }

  public registerEvent(eventId: string, userId: string) {
    const evt = this.state.events.find((e) => e.id === eventId);
    if (!evt) throw new Error('Event not found');

    const already = this.state.eventRegistrations.some((r) => r.eventId === eventId && r.userId === userId);
    if (already) throw new Error('Already registered for this event');

    if (evt.registered_count >= evt.capacity) throw new Error('Event is full');

    this.state.eventRegistrations.push({ eventId, userId });
    evt.registered_count += 1;
    this.persist();
    return true;
  }

  public cancelEventRegistration(eventId: string, userId: string) {
    const prevLen = this.state.eventRegistrations.length;
    this.state.eventRegistrations = this.state.eventRegistrations.filter(
      (r) => !(r.eventId === eventId && r.userId === userId)
    );
    if (this.state.eventRegistrations.length < prevLen) {
      const evt = this.state.events.find((e) => e.id === eventId);
      if (evt && evt.registered_count > 0) evt.registered_count -= 1;
      this.persist();
    }
    return true;
  }

  public deleteEvent(eventId: string): boolean {
    const prev = this.state.events.length;
    this.state.events = this.state.events.filter((e) => e.id !== eventId);
    this.state.eventRegistrations = this.state.eventRegistrations.filter((r) => r.eventId !== eventId);
    if (this.state.events.length !== prev) {
      void supabaseService.deleteEvent(eventId);
      this.persist();
      return true;
    }
    return false;
  }

  public deletePost(postId: string): boolean {
    const prev = this.state.posts.length;
    this.state.posts = this.state.posts.filter((p) => p.id !== postId);
    if (this.state.posts.length !== prev) {
      void supabaseService.deletePost(postId);
      this.persist();
      return true;
    }
    return false;
  }

  public broadcastTaskToCohort(mentorId: string, mentorName: string, title: string, description: string): number {
    const activeMenteeIds = Array.from(
      new Set(
        this.state.requests
          .filter((r) => r.mentor_id === mentorId && r.status === 'accepted')
          .map((r) => r.student_id)
      )
    );
    activeMenteeIds.forEach((studentId) => {
      this.addTask({
        user_id: studentId,
        title: title.trim(),
        description: description.trim() || `Cohort assignment from Mentor ${mentorName}`,
        priority: 'high',
        status: 'todo',
        category: 'Mentorship',
        tags: ['Mentor-Cohort'],
        subtasks: [],
        assigned_by_mentor_id: mentorId,
        mentor_name: mentorName,
      });
      this.addNotification({
        recipient_id: studentId,
        type: 'system',
        title: 'New Cohort Task Assigned',
        body: `${mentorName} assigned "${title.trim()}" to your workspace.`,
      });
    });
    return activeMenteeIds.length;
  }

  // --- Community Posts ---
  public addPost(
    authorId: string,
    content: string,
    postType: CommunityPost['post_type'] = 'general',
    mediaUrl?: string,
    tags?: string[],
    poll?: CommunityPost['poll']
  ) {
    const post: CommunityPost = {
      id: crypto.randomUUID(),
      author_id: authorId,
      content,
      post_type: postType,
      media_url: mediaUrl,
      tags: tags || [],
      ...(poll ? { poll } : {}),
      likes_count: 0,
      comments_count: 0,
      reposts_count: 0,
      created_at: new Date().toISOString(),
      comments: [],
      reactions_summary: {
        like: 0,
        celebrate: 0,
        support: 0,
        love: 0,
        insightful: 0,
        funny: 0,
      },
    };
    this.state.posts.unshift(post);
    this.persist();

    // Sync to Supabase in background
    void supabaseService.createPost({
      id: post.id,
      author_id: authorId,
      content,
      media_url: mediaUrl,
      post_type: postType,
    });

    return post;
  }

  public votePostPoll(postId: string, optionId: string, userId: string): void {
    const post = this.state.posts.find((p) => p.id === postId);
    if (!post?.poll) return;
    post.poll.options = post.poll.options.map((opt) => ({
      ...opt,
      votes: opt.id === optionId
        ? opt.votes.includes(userId)
          ? opt.votes.filter((u) => u !== userId)
          : [...opt.votes, userId]
        : opt.votes.filter((u) => u !== userId),
    }));
    this.persist();
  }

  public toggleLikePost(postId: string) {
    const post = this.state.posts.find((p) => p.id === postId);
    if (post) {
      if (post.is_liked) {
        post.likes_count = Math.max(0, post.likes_count - 1);
        post.is_liked = false;
      } else {
        post.likes_count += 1;
        post.is_liked = true;
      }
      this.persist();
    }
  }

  public addComment(postId: string, authorId: string, content: string) {
    const post = this.state.posts.find((p) => p.id === postId);
    if (post) {
      const c = {
        id: 'c-' + Date.now(),
        post_id: postId,
        author_id: authorId,
        content,
        created_at: new Date().toISOString(),
      };
      if (!post.comments) post.comments = [];
      post.comments.push(c);
      post.comments_count += 1;
      this.persist();

      // Sync to Supabase in background
      void supabaseService.addPostComment(postId, authorId, content);

      return c;
    }
    return null;
  }

  // --- Notifications ---
  public addNotification(notif: Omit<Notification, 'id' | 'created_at'>) {
    const n: Notification = {
      ...notif,
      id: crypto.randomUUID(),
      created_at: new Date().toISOString(),
    };
    this.state.notifications.unshift(n);
    void supabaseService.upsertNotification(n);
    this.persist();
  }

  public receiveExternalNotification(notif: Notification) {
    if (!notif?.id) return;
    const exists = this.state.notifications.some((n) => n.id === notif.id);
    if (!exists) {
      this.state.notifications.unshift(notif);
      this.persist();
    }
  }

  public markNotificationAsRead(id: string) {
    const n = this.state.notifications.find((notif) => notif.id === id);
    if (n && !n.read_at) {
      n.read_at = new Date().toISOString();
      void supabaseService.markNotificationRead(id);
      this.persist();
    }
  }

  public markAllNotificationsAsRead(recipientId: string) {
    this.state.notifications.forEach((n) => {
      if (n.recipient_id === recipientId && !n.read_at) {
        n.read_at = new Date().toISOString();
      }
    });
    this.persist();
  }

  // --- Admin Actions ---
  public verifyMentor(mentorId: string, status: 'approved' | 'rejected', notes?: string) {
    const m = this.state.mentorProfiles.find((mp) => mp.profile_id === mentorId);
    if (m) {
      m.verification_status = status;
      m.verification_notes = notes;
      m.verified_at = status === 'approved' ? new Date().toISOString() : undefined;
      m.updated_at = new Date().toISOString();
      void supabaseService.upsertMentorProfile(m);

      this.addNotification({
        recipient_id: mentorId,
        type: 'mentor_approved',
        title: status === 'approved' ? 'Mentor Application Approved! 🚀' : 'Mentor Application Update',
        body:
          status === 'approved'
            ? 'Your mentor application is verified. Students can now view your profile and book sessions.'
            : `Your application could not be approved at this time: ${notes || 'Criteria not met.'}`,
      });

      this.state.auditLogs.unshift({
        id: 'audit-' + Date.now(),
        action: 'verify_mentor',
        entity_type: 'mentor_profile',
        entity_id: mentorId,
        metadata: { status, notes },
        created_at: new Date().toISOString(),
      });

      this.persist();
    }
  }

  public setUserStatus(userId: string, status: 'active' | 'suspended') {
    const p = this.state.profiles.find((prof) => prof.id === userId);
    if (p) {
      p.account_status = status;
      p.updated_at = new Date().toISOString();
      void supabaseService.updateProfile(userId, { account_status: status });
      this.state.auditLogs.unshift({
        id: 'audit-' + Date.now(),
        action: 'set_user_status',
        entity_type: 'profile',
        entity_id: userId,
        metadata: { status },
        created_at: new Date().toISOString(),
      });
      this.persist();
    }
  }

  // --- Resume & Portfolio Reviews ---
  public submitResume(data: Omit<ResumeReview, 'id' | 'status' | 'created_at'>) {
    const resume: ResumeReview = {
      ...data,
      id: 'res-' + Date.now(),
      status: 'pending_review',
      created_at: new Date().toISOString(),
    };
    if (!this.state.resumes) this.state.resumes = [];
    this.state.resumes.unshift(resume);
    this.persist();
    return resume;
  }

  public reviewResume(
    resumeId: string,
    mentorId: string,
    feedbackText: string,
    rating: number,
    rubric: ResumeReview['rubric']
  ) {
    const r = (this.state.resumes || []).find((res) => res.id === resumeId);
    if (r) {
      r.status = 'reviewed';
      r.mentor_id = mentorId;
      r.feedback_text = feedbackText;
      r.rating = rating;
      r.rubric = rubric;
      r.reviewed_at = new Date().toISOString();

      const mentor = this.getProfile(mentorId);
      this.addNotification({
        recipient_id: r.student_id,
        type: 'feedback_received',
        title: 'Resume Review Completed! 📄',
        body: `${mentor?.full_name || 'An alumni mentor'} reviewed your resume with detailed rubric scores.`,
        related_entity_type: 'resume_review',
        related_entity_id: resumeId,
      });

      this.persist();
    }
    return r;
  }

  // --- Community Polls ---
  public votePoll(pollId: string, optionId: string) {
    const poll = (this.state.polls || []).find((p) => p.id === pollId);
    if (!poll) return;

    const opt = poll.options.find((o) => o.id === optionId);
    if (opt) {
      opt.votes += 1;
      poll.total_votes += 1;
      poll.user_voted_option_id = optionId;
      this.persist();
    }
  }

  // --- Interview Question Practice ---
  public saveInterviewAttempt(questionId: string, userId: string, notes: string) {
    if (!this.state.interviewAttempts) this.state.interviewAttempts = [];
    const attempt: InterviewAttempt = {
      id: 'att-' + Date.now(),
      question_id: questionId,
      user_id: userId,
      notes_solution: notes,
      status: 'completed',
      created_at: new Date().toISOString(),
    };
    this.state.interviewAttempts.unshift(attempt);

    const q = (this.state.interviewQuestions || []).find((quest) => quest.id === questionId);
    if (q) {
      q.practice_count += 1;
    }
    this.persist();
    return attempt;
  }

  // ==========================================================================
  // LINKEDIN PROFESSIONAL SUITE: CONNECTIONS, WORK, SKILLS & RECOMMENDATIONS
  // ==========================================================================

  // --- Supabase Cloud Sync ---
  private mergeById<T extends { id: string }>(
    current: T[],
    incoming: T[],
    prependNew = false
  ): T[] {
    if (!incoming || incoming.length === 0) return current;
    const next = [...current];
    incoming.forEach((item) => {
      const idx = next.findIndex((existing) => existing.id === item.id);
      if (idx >= 0) next[idx] = { ...next[idx], ...item };
      else if (prependNew) next.unshift(item);
      else next.push(item);
    });
    return next;
  }

  public async clearLocalCacheAndResync(activeUserId?: string) {
    if (typeof localStorage !== 'undefined') {
      localStorage.removeItem(STORAGE_KEY);
      localStorage.removeItem('alumniconnect_clean_state_v6');
      localStorage.removeItem('alumniconnect_active_user');
    }
    this.state = JSON.parse(JSON.stringify(EMPTY_STATE));
    this.persist();
    await this.syncWithSupabase(activeUserId);
  }

  public async syncIfStale(activeUserId?: string, minIntervalMs = 8000) {
    const uid = activeUserId || this.activeSyncUserId;
    if (Date.now() - this.lastCloudSyncAt < minIntervalMs) return;
    await this.syncWithSupabase(uid);
  }

  public async syncWithSupabase(activeUserId?: string) {
    if (!supabaseService.isConnected()) return;
    if (activeUserId) {
      this.activeSyncUserId = activeUserId;
    }
    this.lastCloudSyncAt = Date.now();
    try {
      const snapshot = await supabaseService.fetchCloudSnapshot();
      if (snapshot) {
        if (snapshot.profiles.ok) {
          this.state.profiles = this.sanitizeProfiles(snapshot.profiles.rows);
          const allowedIds = new Set(this.state.profiles.map((p) => p.id));
          this.pruneOrphansByActiveProfiles(allowedIds);
        }

        if (snapshot.mentors.ok) {
          const allowedIds = new Set(this.state.profiles.map((p) => p.id));
          this.state.mentorProfiles = snapshot.mentors.rows
            .map((rm) => rm.mentor_profiles)
            .filter(
              (mp): mp is MentorProfile =>
                Boolean(mp) && !this.isLegacySeedId(mp.profile_id) && allowedIds.has(mp.profile_id)
            );
        }

        if (snapshot.posts.ok) {
          this.state.posts = snapshot.posts.rows.filter((rPost) => !this.isLegacySeedId(rPost.id));
        }

        if (snapshot.opportunities.ok) {
          this.state.opportunities = snapshot.opportunities.rows.filter((ro) => !this.isLegacySeedId(ro.id));
        }

        if (snapshot.events.ok) {
          this.state.events = snapshot.events.rows.filter((re) => !this.isLegacySeedId(re.id));
        }

        if (snapshot.feedback.ok) {
          this.state.feedback = snapshot.feedback.rows.filter((rf) => !this.isLegacySeedId(rf.id));
        }

        if (snapshot.projects.ok) {
          this.state.projects = snapshot.projects.rows;
        }
      }

      if (activeUserId) {
        const [
          remoteReqs,
          remoteSessions,
          remoteConvs,
          remoteConnections,
          remoteNotifs,
          remotePrefs,
          remoteTasks,
          remoteGoals,
          remoteRoadmap,
          remoteApps,
          remoteActionItems,
        ] = await Promise.all([
          supabaseService.getMentorshipRequests(activeUserId),
          supabaseService.getMentorshipSessions(activeUserId),
          supabaseService.getConversationsForUser(activeUserId),
          supabaseService.getConnectionsForUser(activeUserId),
          supabaseService.getNotificationsForUser(activeUserId),
          supabaseService.getUserPreferences(activeUserId),
          supabaseService.getTasksForUser(activeUserId),
          supabaseService.getGoalsForUser(activeUserId),
          supabaseService.getRoadmapForUser(activeUserId),
          supabaseService.getApplicationsForUser(activeUserId),
          supabaseService.getActionItemsForUser(activeUserId),
        ]);

        this.state.requests = this.mergeById(this.state.requests, remoteReqs || [], true);
        this.state.sessions = this.mergeById(this.state.sessions, remoteSessions || [], true);
        this.state.conversations = this.mergeById(this.state.conversations, remoteConvs || [], true);
        this.state.connections = this.mergeById(this.state.connections || [], remoteConnections || [], true);
        this.state.notifications = this.mergeById(this.state.notifications, remoteNotifs || [], true);
        this.state.tasks = this.mergeById(this.state.tasks || [], remoteTasks || [], true);
        this.state.goals = this.mergeById(this.state.goals || [], remoteGoals || [], true);
        this.state.applications = this.mergeById(this.state.applications || [], remoteApps || [], true);
        this.state.actionItems = this.mergeById(this.state.actionItems || [], remoteActionItems || [], true);

        if (remoteConvs && remoteConvs.length > 0) {
          const remoteMsgs = await supabaseService.getMessagesForConversations(
            remoteConvs.map((c) => c.id)
          );
          this.state.messages = this.mergeById(this.state.messages, remoteMsgs || []);
        }

        if (remoteRoadmap) {
          this.state.roadmaps = this.mergeById(this.state.roadmaps || [], [remoteRoadmap], true);
        }

        if (remotePrefs) {
          if (!this.state.userPreferences) this.state.userPreferences = {};
          this.state.userPreferences[activeUserId] = remotePrefs;
        }
      }

      this.persist();
      console.log('[DemoStore] ✅ Synchronized with Supabase Cloud successfully');
    } catch (err: any) {
      console.warn('[DemoStore] syncWithSupabase warning:', err.message);
    }
  }

  // --- LinkedIn Reactions on Posts ---
  public togglePostReaction(postId: string, userId: string, reaction: LinkedInReactionType = 'like') {
    const post = this.state.posts.find((p) => p.id === postId);
    if (!post) return;

    if (!post.reactions_summary) {
      post.reactions_summary = {
        like: Math.round(post.likes_count * 0.6) || 1,
        celebrate: Math.round(post.likes_count * 0.2),
        support: 0,
        love: Math.round(post.likes_count * 0.1),
        insightful: Math.round(post.likes_count * 0.1),
        funny: 0,
      };
    }

    if (!this.state.postLikesByUser) this.state.postLikesByUser = {};
    const userLikes = this.state.postLikesByUser[userId] || [];

    if (post.user_reaction === reaction) {
      // Toggle off
      post.user_reaction = undefined;
      post.is_liked = false;
      post.likes_count = Math.max(0, post.likes_count - 1);
      post.reactions_summary[reaction] = Math.max(0, (post.reactions_summary[reaction] || 1) - 1);
      this.state.postLikesByUser[userId] = userLikes.filter((id) => id !== postId);
    } else {
      if (post.user_reaction) {
        // Change reaction type
        post.reactions_summary[post.user_reaction] = Math.max(
          0,
          (post.reactions_summary[post.user_reaction] || 1) - 1
        );
      } else {
        post.likes_count += 1;
      }
      post.user_reaction = reaction;
      post.is_liked = true;
      post.reactions_summary[reaction] = (post.reactions_summary[reaction] || 0) + 1;
      if (!userLikes.includes(postId)) {
        this.state.postLikesByUser[userId] = [...userLikes, postId];
      }
    }

    this.persist();
    // Dispatch to Supabase
    void supabaseService.togglePostLike(postId, userId, reaction);
  }

  public getLikedPostIds(userId: string): string[] {
    const tracked = (this.state.postLikesByUser || {})[userId] || [];
    const fallback = (this.state.posts || []).filter((p) => p.is_liked).map((p) => p.id);
    return Array.from(new Set([...tracked, ...fallback]));
  }

  public toggleBookmarkPost(postId: string) {
    const post = this.state.posts.find((p) => p.id === postId);
    if (post) {
      post.is_saved = !post.is_saved;
      this.persist();
    }
  }

  // --- Network Connections ---
  public getConnections(userId: string): LinkedInConnection[] {
    return (this.state.connections || []).filter(
      (c) => c.requester_id === userId || c.receiver_id === userId
    );
  }

  public getPendingInvitations(userId: string): LinkedInConnection[] {
    return (this.state.connections || []).filter(
      (c) => c.receiver_id === userId && c.status === 'pending'
    );
  }

  public getConnectionStatus(
    userId1: string,
    userId2: string
  ): 'none' | 'pending_sent' | 'pending_received' | 'connected' {
    const conn = (this.state.connections || []).find(
      (c) =>
        (c.requester_id === userId1 && c.receiver_id === userId2) ||
        (c.requester_id === userId2 && c.receiver_id === userId1)
    );
    if (!conn) return 'none';
    if (conn.status === 'accepted') return 'connected';
    if (conn.status === 'pending') {
      return conn.requester_id === userId1 ? 'pending_sent' : 'pending_received';
    }
    return 'none';
  }

  public isConnectedWith(userId1?: string | null, userId2?: string | null): boolean {
    if (!userId1 || !userId2 || userId1 === userId2) return false;
    return this.getConnectionStatus(userId1, userId2) === 'connected';
  }

  public receiveExternalConnection(raw: any): LinkedInConnection | null {
    if (!raw || !raw.requester_id || !raw.receiver_id) return null;
    if (!this.state.connections) this.state.connections = [];

    const existing = this.state.connections.find(
      (c) =>
        c.id === raw.id ||
        (c.requester_id === raw.requester_id && c.receiver_id === raw.receiver_id) ||
        (c.requester_id === raw.receiver_id && c.receiver_id === raw.requester_id)
    );

    const normalized: LinkedInConnection = {
      id: raw.id || existing?.id || this.buildDeterministicPairId('dreamconnect-conn', raw.requester_id, raw.receiver_id),
      requester_id: raw.requester_id,
      receiver_id: raw.receiver_id,
      status: raw.status || 'pending',
      created_at: raw.created_at || existing?.created_at || new Date().toISOString(),
      note: raw.note,
    };

    if (existing) {
      const prevStatus = existing.status;
      Object.assign(existing, normalized);
      if (prevStatus !== 'accepted' && normalized.status === 'accepted') {
        const receiver = this.getProfile(normalized.receiver_id);
        this.addNotification({
          recipient_id: normalized.requester_id,
          type: 'connection_accepted',
          title: 'Connection Accepted!',
          body: `${receiver?.full_name || 'Your contact'} accepted your connection request. Chat & Calls are now unlocked.`,
          related_entity_type: 'connection',
          related_entity_id: normalized.id,
        });
      }
      this.persist();
      return existing;
    }

    this.state.connections.unshift(normalized);
    if (normalized.status === 'pending') {
      const requester = this.getProfile(normalized.requester_id);
      this.addNotification({
        recipient_id: normalized.receiver_id,
        type: 'connection_request',
        title: 'New Connection Request',
        body: `${requester?.full_name || 'A DreamConnect member'} sent you a connection request.`,
        related_entity_type: 'connection',
        related_entity_id: normalized.id,
      });
    }
    this.persist();
    return normalized;
  }

  public sendConnectionRequest(requesterId: string, receiverId: string, note?: string) {
    if (!this.state.connections) this.state.connections = [];
    const existing = this.state.connections.find(
      (c) =>
        (c.requester_id === requesterId && c.receiver_id === receiverId) ||
        (c.requester_id === receiverId && c.receiver_id === requesterId)
    );
    if (existing) {
      if (existing.status === 'ignored') {
        existing.requester_id = requesterId;
        existing.receiver_id = receiverId;
        existing.status = 'pending';
        existing.note = note;
        void supabaseService.upsertConnection(existing, receiverId);
        this.persist();
      }
      return existing;
    }

    const conn: LinkedInConnection = {
      id: this.buildDeterministicPairId('dreamconnect-conn', requesterId, receiverId),
      requester_id: requesterId,
      receiver_id: receiverId,
      status: 'pending',
      created_at: new Date().toISOString(),
      note,
    };
    this.state.connections.unshift(conn);

    const requester = this.getProfile(requesterId);
    this.addNotification({
      recipient_id: receiverId,
      type: 'connection_request',
      title: 'New Connection Request',
      body: `${requester?.full_name || 'A DreamConnect member'} invited you to connect on DreamConnect.`,
      related_entity_type: 'connection',
      related_entity_id: conn.id,
    });

    void supabaseService.upsertConnection(conn, receiverId);
    this.persist();
    return conn;
  }

  public acceptConnection(connectionId: string) {
    const conn = (this.state.connections || []).find((c) => c.id === connectionId);
    if (conn) {
      conn.status = 'accepted';
      const receiver = this.getProfile(conn.receiver_id);
      this.addNotification({
        recipient_id: conn.requester_id,
        type: 'connection_accepted',
        title: 'Connection Accepted!',
        body: `${receiver?.full_name || 'A DreamConnect member'} accepted your connection request. Chat & Calls are now unlocked!`,
        related_entity_type: 'connection',
        related_entity_id: conn.id,
      });
      void supabaseService.upsertConnection(conn, conn.requester_id);
      this.persist();
    }
    return conn;
  }

  public ignoreConnection(connectionId: string) {
    const conn = (this.state.connections || []).find((c) => c.id === connectionId);
    if (conn) {
      conn.status = 'ignored';
      void supabaseService.upsertConnection(conn, conn.requester_id);
      this.persist();
    }
    return conn;
  }

  public cancelConnection(connectionId: string) {
    const conn = (this.state.connections || []).find((c) => c.id === connectionId);
    if (!conn) return false;
    const otherUserId = conn.receiver_id;
    this.state.connections = (this.state.connections || []).filter((c) => c.id !== connectionId);
    this.state.notifications = (this.state.notifications || []).filter(
      (n) => !(n.type === 'connection_request' && n.related_entity_id === connectionId)
    );
    void supabaseService.deleteConnection(connectionId, otherUserId);
    this.persist();
    return true;
  }

  public cancelConnectionRequest(requesterId: string, receiverId: string) {
    const conn = (this.state.connections || []).find(
      (c) =>
        ((c.requester_id === requesterId && c.receiver_id === receiverId) ||
          (c.requester_id === receiverId && c.receiver_id === requesterId)) &&
        c.status === 'pending'
    );
    if (!conn) return false;
    return this.cancelConnection(conn.id);
  }

  public receiveExternalConnectionRemoved(connectionId: string) {
    if (!connectionId) return;
    const hadConn = (this.state.connections || []).some((c) => c.id === connectionId);
    this.state.connections = (this.state.connections || []).filter((c) => c.id !== connectionId);
    this.state.notifications = (this.state.notifications || []).filter(
      (n) => !(n.type === 'connection_request' && n.related_entity_id === connectionId)
    );
    if (hadConn) {
      this.persist();
    }
  }

  // --- Work Experiences ---
  public getExperiences(userId: string): WorkExperience[] {
    return (this.state.experiences || []).filter((e) => e.user_id === userId);
  }

  public addExperience(exp: Omit<WorkExperience, 'id'>) {
    if (!this.state.experiences) this.state.experiences = [];
    const item: WorkExperience = {
      ...exp,
      id: 'exp-' + Date.now(),
    };
    this.state.experiences.unshift(item);
    this.persist();
    return item;
  }

  // --- Education ---
  public getEducation(userId: string): EducationItem[] {
    return (this.state.education || []).filter((e) => e.user_id === userId);
  }

  public addEducation(edu: Omit<EducationItem, 'id'>) {
    if (!this.state.education) this.state.education = [];
    const item: EducationItem = {
      ...edu,
      id: 'edu-' + Date.now(),
    };
    this.state.education.unshift(item);
    this.persist();
    return item;
  }

  // --- Skills & Endorsements (0 baseline) ---
  public getSkillEndorsements(userId: string): SkillItem[] {
    if (!this.state.skillEndorsements) this.state.skillEndorsements = {};
    if (!this.state.skillEndorsements[userId]) {
      const mentor = this.getMentorProfile(userId);
      const initialSkills = mentor?.skills || [];
      this.state.skillEndorsements[userId] = initialSkills.map((name) => ({
        name,
        endorsements_count: 0,
        endorsed_by: [],
      }));
    }
    return this.state.skillEndorsements[userId];
  }

  public endorseSkill(userId: string, skillName: string, endorserId: string) {
    const list = this.getSkillEndorsements(userId);
    const item = list.find((s) => s.name.toLowerCase() === skillName.toLowerCase());
    if (item) {
      if (item.endorsed_by.includes(endorserId)) {
        item.endorsed_by = item.endorsed_by.filter((id) => id !== endorserId);
        item.endorsements_count = Math.max(0, item.endorsements_count - 1);
      } else {
        item.endorsed_by.push(endorserId);
        item.endorsements_count += 1;
        const endorser = this.getProfile(endorserId);
        this.addNotification({
          recipient_id: userId,
          type: 'skill_endorsed',
          title: 'Skill Endorsed! ⭐',
          body: `${endorser?.full_name || 'A connection'} endorsed your skill: ${skillName}.`,
        });
      }
      this.persist();
    }
  }

  // --- Recommendations ---
  public getRecommendations(userId: string): RecommendationItem[] {
    return (this.state.recommendations || []).filter((r) => r.recipient_id === userId);
  }

  public addRecommendation(
    authorId: string,
    recipientId: string,
    relationship: string,
    text: string
  ) {
    if (!this.state.recommendations) this.state.recommendations = [];
    const item: RecommendationItem = {
      id: 'rec-' + Date.now(),
      author_id: authorId,
      recipient_id: recipientId,
      relationship,
      text,
      created_at: new Date().toISOString(),
    };
    this.state.recommendations.unshift(item);

    const author = this.getProfile(authorId);
    this.addNotification({
      recipient_id: recipientId,
      type: 'recommendation_received',
      title: 'New Recommendation Written ✍️',
      body: `${author?.full_name || 'An alumni colleague'} wrote a recommendation for your profile.`,
    });

    this.persist();
    return item;
  }

  // --- Companies / Chapters ---
  public getCompanies(): CompanyChapter[] {
    return this.state.companies || [];
  }

  // ==========================================================================
  // PHASE 2: ADVANCED PRODUCTIVITY & CAREER SUITE METHODS
  // ==========================================================================

  // --- Tasks (Kanban / List) ---
  public getTasks(userId: string): StudentTask[] {
    return (this.state.tasks || []).filter((t) => t.user_id === userId);
  }

  public addTask(task: Omit<StudentTask, 'id' | 'created_at' | 'updated_at'>): StudentTask {
    if (!this.state.tasks) this.state.tasks = [];
    const newTask: StudentTask = {
      ...task,
      id: 'task-' + Date.now(),
      created_at: new Date().toISOString(),
      updated_at: new Date().toISOString(),
    };
    this.state.tasks.unshift(newTask);
    this.addXp(task.user_id, 25, 'Created new career task');
    void supabaseService.upsertTask(newTask);
    this.persist();
    return newTask;
  }

  public updateTask(taskId: string, updates: Partial<StudentTask>): StudentTask | null {
    const t = (this.state.tasks || []).find((item) => item.id === taskId);
    if (t) {
      const wasCompleted = t.status === 'completed';
      Object.assign(t, updates, { updated_at: new Date().toISOString() });
      if (!wasCompleted && t.status === 'completed') {
        this.addXp(t.user_id, 50, 'Completed career task: ' + t.title);
      }
      void supabaseService.upsertTask(t);
      this.persist();
      return t;
    }
    return null;
  }

  public deleteTask(taskId: string): boolean {
    const initialLen = (this.state.tasks || []).length;
    this.state.tasks = (this.state.tasks || []).filter((t) => t.id !== taskId);
    if (this.state.tasks.length !== initialLen) {
      void supabaseService.deleteTask(taskId);
      this.persist();
      return true;
    }
    return false;
  }

  public toggleSubtask(taskId: string, subtaskId: string): StudentTask | null {
    const t = (this.state.tasks || []).find((item) => item.id === taskId);
    if (t) {
      const st = t.subtasks.find((sub) => sub.id === subtaskId);
      if (st) {
        st.completed = !st.completed;
        const allCompleted = t.subtasks.length > 0 && t.subtasks.every((s) => s.completed);
        if (allCompleted) t.status = 'completed';
        void supabaseService.upsertTask(t);
        this.persist();
        return t;
      }
    }
    return null;
  }

  // --- Career Goals ---
  public getGoals(userId: string): CareerGoal[] {
    return (this.state.goals || []).filter((g) => g.user_id === userId);
  }

  public addGoal(goal: Omit<CareerGoal, 'id' | 'created_at'>): CareerGoal {
    if (!this.state.goals) this.state.goals = [];
    const newGoal: CareerGoal = {
      ...goal,
      id: 'goal-' + Date.now(),
      created_at: new Date().toISOString(),
    };
    this.state.goals.unshift(newGoal);
    this.addXp(goal.user_id, 40, 'Defined new milestone career goal');
    void supabaseService.upsertGoal(newGoal);
    this.persist();
    return newGoal;
  }

  public updateGoal(goalId: string, updates: Partial<CareerGoal>): CareerGoal | null {
    const g = (this.state.goals || []).find((item) => item.id === goalId);
    if (g) {
      Object.assign(g, updates);
      if (g.progress >= 100 && g.status !== 'completed') {
        g.status = 'completed';
        this.addXp(g.user_id, 100, 'Mastered career goal: ' + g.title);
      }
      void supabaseService.upsertGoal(g);
      this.persist();
      return g;
    }
    return null;
  }

  public toggleGoalMilestone(goalId: string, milestoneId: string): CareerGoal | null {
    const g = (this.state.goals || []).find((item) => item.id === goalId);
    if (g) {
      const m = g.milestones.find((mile) => mile.id === milestoneId);
      if (m) {
        m.completed = !m.completed;
        const completedCount = g.milestones.filter((mile) => mile.completed).length;
        g.progress = Math.round((completedCount / g.milestones.length) * 100);
        if (g.progress === 100) {
          g.status = 'completed';
          this.addXp(g.user_id, 100, 'Completed all milestones for ' + g.title);
        }
        this.persist();
        return g;
      }
    }
    return null;
  }

  // --- Habits & Activity Heatmap ---
  public getHabits(userId: string): HabitItem[] {
    return (this.state.habits || []).filter((h) => h.user_id === userId);
  }

  public toggleHabitDate(habitId: string, dateStr: string): HabitItem | null {
    const h = (this.state.habits || []).find((item) => item.id === habitId);
    if (h) {
      if (!h.completion_history) h.completion_history = {};
      const wasDone = Boolean(h.completion_history[dateStr]);
      if (wasDone) {
        delete h.completion_history[dateStr];
        h.streak = Math.max(0, h.streak - 1);
      } else {
        h.completion_history[dateStr] = true;
        h.streak += 1;
        if (h.streak > h.best_streak) h.best_streak = h.streak;
        this.addXp(h.user_id, 20, 'Logged daily habit: ' + h.title);
      }
      this.persist();
      return h;
    }
    return null;
  }

  public addHabit(habit: Omit<HabitItem, 'id' | 'created_at' | 'streak' | 'best_streak' | 'completion_history'>): HabitItem {
    if (!this.state.habits) this.state.habits = [];
    const newHabit: HabitItem = {
      ...habit,
      id: 'habit-' + Date.now(),
      streak: 1,
      best_streak: 1,
      completion_history: { [new Date().toISOString().split('T')[0]]: true },
      created_at: new Date().toISOString(),
    };
    this.state.habits.push(newHabit);
    this.persist();
    return newHabit;
  }

  // --- Focus Sessions (Pomodoro) ---
  public getFocusSessions(userId: string): FocusSession[] {
    return (this.state.focusSessions || []).filter((f) => f.user_id === userId);
  }

  public logFocusSession(session: Omit<FocusSession, 'id' | 'completed_at'>): FocusSession {
    if (!this.state.focusSessions) this.state.focusSessions = [];
    const newSession: FocusSession = {
      ...session,
      id: 'fs-' + Date.now(),
      completed_at: new Date().toISOString(),
    };
    this.state.focusSessions.unshift(newSession);
    this.addXp(session.user_id, Math.round(session.duration_minutes * 1.5), 'Completed focus work session');
    this.persist();
    return newSession;
  }

  // --- Knowledge Vault & Notes ---
  public getNotes(userId: string): KnowledgeNote[] {
    return (this.state.notes || []).filter((n) => n.user_id === userId);
  }

  public addNote(note: Omit<KnowledgeNote, 'id' | 'created_at' | 'updated_at'>): KnowledgeNote {
    if (!this.state.notes) this.state.notes = [];
    const newNote: KnowledgeNote = {
      ...note,
      id: 'note-' + Date.now(),
      created_at: new Date().toISOString(),
      updated_at: new Date().toISOString(),
    };
    this.state.notes.unshift(newNote);
    this.persist();
    return newNote;
  }

  public updateNote(noteId: string, updates: Partial<KnowledgeNote>): KnowledgeNote | null {
    const n = (this.state.notes || []).find((item) => item.id === noteId);
    if (n) {
      Object.assign(n, updates, { updated_at: new Date().toISOString() });
      this.persist();
      return n;
    }
    return null;
  }

  public deleteNote(noteId: string): boolean {
    const initialLen = (this.state.notes || []).length;
    this.state.notes = (this.state.notes || []).filter((n) => n.id !== noteId);
    if (this.state.notes.length !== initialLen) {
      this.persist();
      return true;
    }
    return false;
  }

  public getNoteFolders(userId: string): NoteFolder[] {
    return (this.state.noteFolders || []).filter((f) => f.user_id === userId);
  }

  public addNoteFolder(userId: string, name: string, color: string = '#6366f1'): NoteFolder {
    if (!this.state.noteFolders) this.state.noteFolders = [];
    const folder: NoteFolder = {
      id: 'folder-' + Date.now(),
      user_id: userId,
      name,
      color,
      created_at: new Date().toISOString(),
    };
    this.state.noteFolders.push(folder);
    this.persist();
    return folder;
  }

  // --- Daily Planner ---
  public getDailyPlan(userId: string, dateStr: string): DailyPlanSchedule | null {
    return (this.state.dailyPlans || []).find((dp) => dp.user_id === userId && dp.date === dateStr) || null;
  }

  public saveDailyPlan(plan: Omit<DailyPlanSchedule, 'id' | 'created_at'>): DailyPlanSchedule {
    if (!this.state.dailyPlans) this.state.dailyPlans = [];
    const existingIdx = this.state.dailyPlans.findIndex(
      (dp) => dp.user_id === plan.user_id && dp.date === plan.date
    );
    const newPlan: DailyPlanSchedule = {
      ...plan,
      id: 'plan-' + Date.now(),
      created_at: new Date().toISOString(),
    };
    if (existingIdx >= 0) {
      this.state.dailyPlans[existingIdx] = newPlan;
    } else {
      this.state.dailyPlans.unshift(newPlan);
    }
    this.addXp(plan.user_id, 30, 'Generated daily focus timetable');
    this.persist();
    return newPlan;
  }

  public toggleDailyPlanBlock(planId: string, blockId: string): DailyPlanSchedule | null {
    const p = (this.state.dailyPlans || []).find((dp) => dp.id === planId);
    if (p) {
      const b = p.time_blocks.find((tb) => tb.id === blockId);
      if (b) {
        b.completed = !b.completed;
        if (b.completed) {
          this.addXp(p.user_id, 15, 'Completed time block: ' + b.activity);
        }
        this.persist();
        return p;
      }
    }
    return null;
  }

  // --- Career Roadmaps ---
  public getRoadmap(userId: string): CareerRoadmap | null {
    return (this.state.roadmaps || []).find((r) => r.user_id === userId) || null;
  }

  public saveRoadmap(roadmap: Omit<CareerRoadmap, 'id' | 'created_at' | 'updated_at'>): CareerRoadmap {
    if (!this.state.roadmaps) this.state.roadmaps = [];
    const existingIdx = this.state.roadmaps.findIndex((r) => r.user_id === roadmap.user_id);
    const item: CareerRoadmap = {
      ...roadmap,
      id: 'roadmap-' + Date.now(),
      created_at: new Date().toISOString(),
      updated_at: new Date().toISOString(),
    };
    if (existingIdx >= 0) {
      this.state.roadmaps[existingIdx] = item;
    } else {
      this.state.roadmaps.unshift(item);
    }
    void supabaseService.upsertRoadmap(item);
    this.persist();
    return item;
  }

  public updateMilestoneStatus(
    roadmapId: string,
    milestoneId: string,
    status: RoadmapMilestone['status']
  ): CareerRoadmap | null {
    const r = (this.state.roadmaps || []).find((rm) => rm.id === roadmapId);
    if (r) {
      const m = r.milestones.find((mile) => mile.id === milestoneId);
      if (m) {
        m.status = status;
        r.updated_at = new Date().toISOString();
        if (status === 'completed') {
          this.addXp(r.user_id, 150, 'Completed Roadmap Milestone: ' + m.title);
        }
        void supabaseService.upsertRoadmap(r);
        this.persist();
        return r;
      }
    }
    return null;
  }

  // --- Gamification & XP Engine (starts strictly at 0 until earned) ---
  public getGamification(userId: string): GamificationProfile {
    if (!userId) {
      return {
        user_id: '',
        total_xp: 0,
        current_level: 1,
        learning_streak_days: 0,
        weekly_productivity_score: 0,
        badges_earned: [],
      };
    }
    if (!this.state.gamification) this.state.gamification = {};
    if (!this.state.gamification[userId]) {
      this.state.gamification[userId] = {
        user_id: userId,
        total_xp: 0,
        current_level: 1,
        learning_streak_days: 0,
        weekly_productivity_score: 0,
        badges_earned: [],
      };
    }
    return this.state.gamification[userId];
  }

  public addXp(userId: string, amount: number, reason?: string) {
    if (!userId) return;
    const prof = this.getGamification(userId);
    prof.total_xp += amount;
    const newLevel = Math.floor(prof.total_xp / 250) + 1;
    if (newLevel > prof.current_level) {
      prof.current_level = newLevel;
      this.addNotification({
        recipient_id: userId,
        type: 'level_up',
        title: `Leveled Up! Level ${newLevel} Reached`,
        body: `Congratulations! You unlocked Level ${newLevel} on DreamConnect (${reason || 'Productivity milestone'}).`,
      });
    }
    prof.weekly_productivity_score = Math.min(100, Math.round(prof.total_xp / 10));
    this.persist();
  }

  // ==========================================
  // Referral Desk Management
  // ==========================================
  public getReferrals(userId?: string): AlumniReferralRequest[] {
    const refs = this.state.referrals || [];
    if (!userId) return refs;
    return refs.filter((r) => r.student_id === userId || r.mentor_id === userId);
  }

  public addReferral(
    data: Omit<AlumniReferralRequest, 'id' | 'created_at' | 'updated_at'>
  ): AlumniReferralRequest {
    const newRef: AlumniReferralRequest = {
      ...data,
      id: 'ref-' + Date.now(),
      created_at: new Date().toISOString(),
      updated_at: new Date().toISOString(),
    };
    if (!this.state.referrals) this.state.referrals = [];
    this.state.referrals.unshift(newRef);

    // Notify mentor
    this.addNotification({
      recipient_id: data.mentor_id,
      type: 'referral_request',
      title: `New Referral Request from ${data.student_name}`,
      body: `${data.student_name} requested an employee referral for "${data.job_title}" at ${data.mentor_company}.`,
    });

    this.persist();
    return newRef;
  }

  public updateReferralStatus(
    id: string,
    status: ReferralStatus,
    feedback?: string
  ): AlumniReferralRequest | null {
    const item = (this.state.referrals || []).find((r) => r.id === id);
    if (!item) return null;

    item.status = status;
    if (feedback !== undefined) item.feedback = feedback;
    item.updated_at = new Date().toISOString();

    const statusLabels: Record<ReferralStatus, string> = {
      requested: 'Referral Requested',
      alumni_reviewed: 'Alumni Reviewed Your Pitch',
      submitted_to_hr: 'Officially Submitted to HR Portal',
      interview_scheduled: 'Interview Scheduled by Recruiter',
      offered: 'Offer Extended! 🎉',
      rejected: 'Application Not Advanced',
    };

    // Notify student
    this.addNotification({
      recipient_id: item.student_id,
      type: 'referral_update',
      title: `Referral Status Updated: ${statusLabels[status]}`,
      body: `Your referral application for ${item.job_title} at ${item.mentor_company} was updated by ${item.mentor_name}.`,
    });

    this.persist();
    return item;
  }

  // ==========================================
  // Student Project Showcase
  // ==========================================
  public getProjects(category?: string): StudentProject[] {
    const projs = this.state.projects || [];
    if (!category || category === 'all') return projs;
    return projs.filter((p) => p.category === category);
  }

  public addProject(
    data: Omit<StudentProject, 'id' | 'created_at' | 'upvotes' | 'upvoted_by' | 'alumni_endorsed'>
  ): StudentProject {
    const newProj: StudentProject = {
      ...data,
      id: 'proj-' + Date.now(),
      upvotes: 1,
      upvoted_by: [data.student_id],
      alumni_endorsed: false,
      created_at: new Date().toISOString(),
    };
    if (!this.state.projects) this.state.projects = [];
    this.state.projects.unshift(newProj);
    this.addXp(data.student_id, 100, 'Launched Project on Campus Showcase');
    this.persist();
    return newProj;
  }

  public toggleProjectUpvote(projectId: string, userId: string): boolean {
    const proj = (this.state.projects || []).find((p) => p.id === projectId);
    if (!proj) return false;

    const idx = proj.upvoted_by.indexOf(userId);
    if (idx === -1) {
      proj.upvoted_by.push(userId);
      proj.upvotes += 1;
      this.addXp(proj.student_id, 15, 'Project Upvoted by Community');
    } else {
      proj.upvoted_by.splice(idx, 1);
      proj.upvotes = Math.max(0, proj.upvotes - 1);
    }
    this.persist();
    return true;
  }

  public endorseProject(projectId: string, mentorName: string): boolean {
    const proj = (this.state.projects || []).find((p) => p.id === projectId);
    if (!proj) return false;

    proj.alumni_endorsed = true;
    proj.endorsed_by = mentorName;
    this.addXp(proj.student_id, 150, 'Project Endorsed by Atria Alumni');
    this.persist();
    return true;
  }

  // ==========================================
  // Startups & Co-Founder Matching
  // ==========================================
  public getStartups(): StartupPitch[] {
    return this.state.startups || [];
  }

  public addStartup(data: Omit<StartupPitch, 'id' | 'interested_user_ids' | 'created_at'>): StartupPitch {
    const pitch: StartupPitch = {
      ...data,
      id: 'st-' + Date.now(),
      interested_user_ids: [],
      created_at: new Date().toISOString(),
    };
    if (!this.state.startups) this.state.startups = [];
    this.state.startups.unshift(pitch);
    this.addXp(data.founder_id, 80, 'Published Startup Pitch');
    this.persist();
    return pitch;
  }

  public toggleStartupInterest(startupId: string, userId: string): boolean {
    const pitch = (this.state.startups || []).find((s) => s.id === startupId);
    if (!pitch) return false;
    const idx = pitch.interested_user_ids.indexOf(userId);
    if (idx === -1) {
      pitch.interested_user_ids.push(userId);
      this.addXp(userId, 25, 'Expressed Co-Founder Interest');
    } else {
      pitch.interested_user_ids.splice(idx, 1);
    }
    this.persist();
    return true;
  }

  // ==========================================
  // Anonymous Career Doubts
  // ==========================================
  public getDoubts(): CareerDoubt[] {
    return this.state.doubts || [];
  }

  public addDoubt(category: CareerDoubt['category'], question: string): CareerDoubt {
    const doubt: CareerDoubt = {
      id: 'dbt-' + Date.now(),
      category,
      question,
      upvotes: 1,
      answers: [],
      is_resolved: false,
      created_at: new Date().toISOString(),
    };
    if (!this.state.doubts) this.state.doubts = [];
    this.state.doubts.unshift(doubt);
    this.persist();
    return doubt;
  }

  public answerDoubt(doubtId: string, mentorId: string, mentorName: string, mentorRole: string, body: string): boolean {
    const doubt = (this.state.doubts || []).find((d) => d.id === doubtId);
    if (!doubt) return false;
    doubt.answers.push({
      id: 'ans-' + Date.now(),
      mentor_id: mentorId,
      mentor_name: mentorName,
      mentor_role: mentorRole,
      body,
      upvotes: 1,
      created_at: new Date().toISOString(),
    });
    doubt.is_resolved = true;
    this.addXp(mentorId, 40, 'Answered Anonymous Student Career Doubt');
    this.persist();
    return true;
  }

  public upvoteDoubt(doubtId: string): boolean {
    const doubt = (this.state.doubts || []).find((d) => d.id === doubtId);
    if (!doubt) return false;
    doubt.upvotes += 1;
    this.persist();
    return true;
  }

  // ==========================================
  // Discussion Rooms
  // ==========================================
  public getDiscussionRooms(): DiscussionRoom[] {
    return this.state.discussionRooms || [];
  }

  public getRoomMessages(roomId: string): DiscussionMessage[] {
    return (this.state.discussionMessages || []).filter((m) => m.room_id === roomId);
  }

  public postRoomMessage(roomId: string, senderId: string, senderName: string, senderRole: string, body: string): DiscussionMessage {
    const msg: DiscussionMessage = {
      id: 'rmsg-' + Date.now(),
      room_id: roomId,
      sender_id: senderId,
      sender_name: senderName,
      sender_role: senderRole,
      body,
      upvotes: 0,
      created_at: new Date().toISOString(),
    };
    if (!this.state.discussionMessages) this.state.discussionMessages = [];
    this.state.discussionMessages.push(msg);
    this.addXp(senderId, 10, 'Contributed in Community Discussion Room');
    this.persist();
    return msg;
  }

  // ==========================================
  // Consented Meeting Summaries
  // ==========================================
  public getMeetingSummaries(): MeetingSummary[] {
    return this.state.meetingSummaries || [];
  }

  public addMeetingSummary(data: Omit<MeetingSummary, 'id' | 'created_at'>): MeetingSummary {
    const summary: MeetingSummary = {
      ...data,
      id: 'sum-' + Date.now(),
      created_at: new Date().toISOString(),
    };
    if (!this.state.meetingSummaries) this.state.meetingSummaries = [];
    this.state.meetingSummaries.unshift(summary);
    this.persist();
    return summary;
  }

  // ==========================================
  // Reverse Mentorship & Skill Exchange
  // ==========================================
  public getSkillExchanges(): SkillExchangeOffer[] {
    return this.state.skillExchanges || [];
  }

  public addSkillExchange(data: Omit<SkillExchangeOffer, 'id' | 'status' | 'created_at'>): SkillExchangeOffer {
    const offer: SkillExchangeOffer = {
      ...data,
      id: 'sx-' + Date.now(),
      status: 'open',
      created_at: new Date().toISOString(),
    };
    if (!this.state.skillExchanges) this.state.skillExchanges = [];
    this.state.skillExchanges.unshift(offer);
    this.addXp(data.creator_id, 40, 'Posted Reverse Mentorship Offer');
    this.persist();
    return offer;
  }

  public acceptSkillExchange(offerId: string, matcherId: string, matcherName: string): boolean {
    const offer = (this.state.skillExchanges || []).find((o) => o.id === offerId);
    if (!offer) return false;
    offer.status = 'matched';
    offer.matched_with_name = matcherName;
    this.addXp(matcherId, 60, 'Matched for Reverse Mentorship Exchange');
    this.persist();
    return true;
  }

  // ==========================================
  // Alumni Stories & Onboarding
  // ==========================================
  public getAlumniStories(): AlumniStory[] {
    return this.state.alumniStories || [];
  }

  public saveOnboarding(pref: OnboardingPreference): void {
    if (!this.state.onboardingPreferences) this.state.onboardingPreferences = {};
    this.state.onboardingPreferences[pref.user_id] = pref;
    const p = this.getProfile(pref.user_id);
    if (p) {
      p.headline = `${pref.target_role} Candidate | ${pref.skills.slice(0, 3).join(', ')}`;
      p.profile_completion = Math.max(p.profile_completion, 90);
    }
    this.addXp(pref.user_id, 100, 'Completed Personalized Onboarding');
    this.persist();
  }

  public getOnboarding(userId: string): OnboardingPreference | null {
    return (this.state.onboardingPreferences || {})[userId] || null;
  }

  // ==========================================
  // Campus Study & Hackathon Squads
  // ==========================================
  public getCampusSquads(): CampusSquad[] {
    return this.state.campusSquads || [];
  }

  public createCampusSquad(
    data: Omit<CampusSquad, 'id' | 'member_ids' | 'created_at'>
  ): CampusSquad {
    if (!this.state.campusSquads) this.state.campusSquads = [];
    const squad: CampusSquad = {
      ...data,
      id: 'squad-' + Date.now(),
      member_ids: data.creator_id ? [data.creator_id] : [],
      created_at: new Date().toISOString(),
    };
    this.state.campusSquads.unshift(squad);
    if (data.creator_id) this.addXp(data.creator_id, 40, 'Launched Campus Squad: ' + data.name);
    this.persist();
    return squad;
  }

  public toggleJoinSquad(squadId: string, userId: string): void {
    const squad = (this.state.campusSquads || []).find((s) => s.id === squadId);
    if (!squad || !userId) return;
    if (squad.member_ids.includes(userId)) {
      squad.member_ids = squad.member_ids.filter((id) => id !== userId);
    } else {
      squad.member_ids.push(userId);
      this.addXp(userId, 20, 'Joined Campus Squad: ' + squad.name);
    }
    this.persist();
  }

  // ==========================================
  // Placement & Campus Drives Tracker
  // ==========================================
  public getPlacementDrives(): PlacementDrive[] {
    return this.state.placementDrives || [];
  }

  public addPlacementDrive(
    data: Omit<PlacementDrive, 'id' | 'registered_user_ids' | 'created_at'>
  ): PlacementDrive {
    if (!this.state.placementDrives) this.state.placementDrives = [];
    const drive: PlacementDrive = {
      ...data,
      id: 'drive-' + Date.now(),
      registered_user_ids: [],
      created_at: new Date().toISOString(),
    };
    this.state.placementDrives.unshift(drive);
    this.persist();
    return drive;
  }

  public toggleRegisterDrive(driveId: string, userId: string): void {
    const drive = (this.state.placementDrives || []).find((d) => d.id === driveId);
    if (!drive || !userId) return;
    if (drive.registered_user_ids.includes(userId)) {
      drive.registered_user_ids = drive.registered_user_ids.filter((id) => id !== userId);
    } else {
      drive.registered_user_ids.push(userId);
      this.addXp(userId, 25, 'Registered for Placement Drive: ' + drive.company);
    }
    this.persist();
  }

  // ==========================================
  // ATRIA COMMUNITY 2.0: Synced Auth Profile Cache, Preferences,
  // Bookmarks, Action Items, Reports & Growth Intelligence
  // ==========================================
  public upsertExternalProfile(profile: Profile, mentorProfile?: MentorProfile | null): void {
    const idx = this.state.profiles.findIndex((p) => p.id === profile.id);
    if (idx >= 0) {
      this.state.profiles[idx] = { ...this.state.profiles[idx], ...profile };
    } else {
      this.state.profiles.unshift(profile);
    }

    if (mentorProfile) {
      const mIdx = this.state.mentorProfiles.findIndex((m) => m.profile_id === mentorProfile.profile_id);
      if (mIdx >= 0) {
        this.state.mentorProfiles[mIdx] = { ...this.state.mentorProfiles[mIdx], ...mentorProfile };
      } else {
        this.state.mentorProfiles.unshift(mentorProfile);
      }
    }
    this.persist();
  }

  public getUserPreferences(userId: string): UserPreferences {
    const existing = (this.state.userPreferences || {})[userId];
    if (existing) return existing;
    const p = this.getProfile(userId);
    return {
      user_id: userId,
      theme: 'dark',
      profile_visibility: p?.profile_visibility || 'public',
      email_notifications: true,
      session_reminders: true,
      opportunity_alerts: true,
      weekly_digest: false,
      updated_at: new Date().toISOString(),
    };
  }

  public saveUserPreferences(userId: string, updates: Partial<UserPreferences>): UserPreferences {
    if (!this.state.userPreferences) this.state.userPreferences = {};
    const current = this.getUserPreferences(userId);
    const next: UserPreferences = {
      ...current,
      ...updates,
      user_id: userId,
      updated_at: new Date().toISOString(),
    };
    this.state.userPreferences[userId] = next;

    if (updates.profile_visibility) {
      this.updateProfile(userId, { profile_visibility: updates.profile_visibility });
    }
    void supabaseService.upsertUserPreferences({
      user_id: userId,
      theme: next.theme,
      profile_visibility: next.profile_visibility,
      email_notifications: next.email_notifications,
      session_reminders: next.session_reminders,
      opportunity_alerts: next.opportunity_alerts,
      weekly_digest: next.weekly_digest,
    });

    this.persist();
    return next;
  }

  public getBookmarkedPostIds(userId: string): string[] {
    return (this.state.postBookmarks || {})[userId] || [];
  }

  public toggleUserPostBookmark(postId: string, userId: string): boolean {
    if (!this.state.postBookmarks) this.state.postBookmarks = {};
    const current = this.state.postBookmarks[userId] || [];
    const exists = current.includes(postId);
    this.state.postBookmarks[userId] = exists
      ? current.filter((id) => id !== postId)
      : [...current, postId];
    this.toggleBookmarkPost(postId);
    return !exists;
  }

  public getContentReports(): ContentReport[] {
    return this.state.contentReports || [];
  }

  public reportContent(data: {
    reporter_id: string;
    target_type: ContentReport['target_type'];
    target_id: string;
    reason: string;
  }): ContentReport {
    if (!this.state.contentReports) this.state.contentReports = [];
    const report: ContentReport = {
      id: 'rep-' + Date.now(),
      reporter_id: data.reporter_id,
      target_type: data.target_type,
      target_id: data.target_id,
      reason: data.reason.trim(),
      status: 'pending',
      created_at: new Date().toISOString(),
    };
    this.state.contentReports.unshift(report);
    this.logAudit(data.reporter_id, 'CONTENT_REPORTED', data.target_type, {
      targetId: data.target_id,
      reason: data.reason,
    });
    this.persist();
    return report;
  }

  public updateReportStatus(reportId: string, status: ContentReport['status'], adminId = 'admin'): void {
    const rep = (this.state.contentReports || []).find((r) => r.id === reportId);
    if (!rep) return;
    rep.status = status;
    this.logAudit(adminId, 'REPORT_MODERATED', rep.target_type, { reportId, status, targetId: rep.target_id });
    this.persist();
  }

  public getActionItems(userId: string, role: UserRole): MentorshipActionItem[] {
    const items = this.state.actionItems || [];
    if (role === 'admin') return items;
    if (role === 'mentor') return items.filter((a) => a.mentor_id === userId);
    return items.filter((a) => a.student_id === userId);
  }

  public addActionItem(data: {
    session_id?: string;
    student_id: string;
    mentor_id: string;
    title: string;
    description?: string;
    priority?: MentorshipActionItem['priority'];
    due_date?: string;
  }): MentorshipActionItem {
    if (!this.state.actionItems) this.state.actionItems = [];
    const item: MentorshipActionItem = {
      id: crypto.randomUUID(),
      session_id: data.session_id,
      student_id: data.student_id,
      mentor_id: data.mentor_id,
      title: data.title.trim(),
      description: data.description?.trim(),
      priority: data.priority || 'medium',
      status: 'pending',
      due_date: data.due_date,
      created_at: new Date().toISOString(),
      updated_at: new Date().toISOString(),
    };
    this.state.actionItems.unshift(item);
    void supabaseService.upsertActionItem(item);

    const mentor = this.getProfile(data.mentor_id);
    this.addNotification({
      recipient_id: data.student_id,
      type: 'announcement',
      title: 'New Mentor Action Plan Item',
      body: `${mentor?.full_name || 'Your Mentor'} assigned: "${item.title}"`,
    });
    this.persist();
    return item;
  }

  public updateActionItemStatus(itemId: string, status: MentorshipActionItem['status']): void {
    const item = (this.state.actionItems || []).find((a) => a.id === itemId);
    if (!item) return;
    item.status = status;
    item.updated_at = new Date().toISOString();
    if (status === 'completed') {
      item.completed_at = new Date().toISOString();
      this.addXp(item.student_id, 50, `Completed mentor action item: ${item.title}`);
    }
    void supabaseService.upsertActionItem(item);
    this.persist();
  }

  public deleteGoal(goalId: string): void {
    this.state.goals = this.state.goals.filter((g) => g.id !== goalId);
    void supabaseService.deleteGoal(goalId);
    this.persist();
  }
}

export const demoStore = new DemoStore();
