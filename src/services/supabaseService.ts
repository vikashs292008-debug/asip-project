// ============================================================================
// DreamConnect – Live Supabase Cloud Service
// Provides bidirectional data sync, real-time channels, and database operations
// ============================================================================

import { supabase, isSupabaseConfigured } from '../lib/supabase';
import type {
  Profile,
  MentorProfile,
  MentorWithProfile,
  CommunityPost,
  Opportunity,
  EventItem,
  MentorshipRequest,
  MentorshipSession,
  Conversation,
  Message,
  Notification,
  FeedbackItem,
  StudentTask,
  CareerGoal,
  CareerRoadmap,
  JobApplicationTracker,
  MentorshipActionItem,
  StudentProject,
  LinkedInReactionType,
  LinkedInConnection,
} from '../types/database';

const UUID_REGEX = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const isValidUuid = (v?: string | null): v is string => !!v && UUID_REGEX.test(v);

class SupabaseService {
  public isConnected(): boolean {
    return isSupabaseConfigured;
  }

  // --------------------------------------------------------------------------
  // PROFILES & MENTORS
  // --------------------------------------------------------------------------
  public async fetchCloudSnapshot(): Promise<{
    profiles: { ok: boolean; rows: Profile[] };
    mentors: { ok: boolean; rows: MentorWithProfile[] };
    posts: { ok: boolean; rows: CommunityPost[] };
    opportunities: { ok: boolean; rows: Opportunity[] };
    events: { ok: boolean; rows: EventItem[] };
    feedback: { ok: boolean; rows: FeedbackItem[] };
    projects: { ok: boolean; rows: StudentProject[] };
  } | null> {
    if (!isSupabaseConfigured) return null;
    const safeQuery = async <T>(fn: () => PromiseLike<{ data: any; error: any }>, map?: (d: any[]) => T[]): Promise<{ ok: boolean; rows: T[] }> => {
      try {
        const { data, error } = await fn();
        if (error) return { ok: false, rows: [] };
        const arr = Array.isArray(data) ? data : [];
        return { ok: true, rows: map ? map(arr) : (arr as T[]) };
      } catch {
        return { ok: false, rows: [] };
      }
    };

    const [profiles, mentors, posts, opportunities, events, feedback, projects] = await Promise.all([
      safeQuery<Profile>(() => supabase.from('profiles').select('*').order('created_at', { ascending: false })),
      safeQuery<MentorWithProfile>(
        () => supabase.from('profiles').select('*, mentor_profiles!inner(*)').eq('role', 'mentor'),
        (rows) =>
          rows.map((row) => ({
            ...row,
            mentor_profiles: Array.isArray(row.mentor_profiles) ? row.mentor_profiles[0] : row.mentor_profiles,
          }))
      ),
      safeQuery<CommunityPost>(() =>
        supabase.from('community_posts').select('*, author:profiles(*)').order('created_at', { ascending: false })
      ),
      safeQuery<Opportunity>(() =>
        supabase.from('opportunities').select('*, poster:profiles(*)').order('created_at', { ascending: false })
      ),
      safeQuery<EventItem>(() => supabase.from('events').select('*').order('starts_at', { ascending: true })),
      safeQuery<FeedbackItem>(() => supabase.from('feedback').select('*').order('created_at', { ascending: false })),
      safeQuery<StudentProject>(() => supabase.from('student_projects').select('*').order('created_at', { ascending: false })),
    ]);

    return { profiles, mentors, posts, opportunities, events, feedback, projects };
  }

  public async getProfiles(): Promise<Profile[]> {
    if (!isSupabaseConfigured) return [];
    try {
      const { data, error } = await supabase
        .from('profiles')
        .select('*')
        .order('created_at', { ascending: false });

      if (error) {
        console.warn('[SupabaseService] getProfiles error:', error.message);
        return [];
      }
      return (data as Profile[]) || [];
    } catch (err: any) {
      console.warn('[SupabaseService] getProfiles exception:', err.message);
      return [];
    }
  }

  public async getMentors(): Promise<MentorWithProfile[]> {
    if (!isSupabaseConfigured) return [];
    try {
      const { data, error } = await supabase
        .from('profiles')
        .select(`
          *,
          mentor_profiles!inner(*)
        `)
        .eq('role', 'mentor');

      if (error) {
        console.warn('[SupabaseService] getMentors error:', error.message);
        return [];
      }
      return (data as any[])?.map((row) => ({
        ...row,
        mentor_profiles: Array.isArray(row.mentor_profiles)
          ? row.mentor_profiles[0]
          : row.mentor_profiles,
      })) as MentorWithProfile[];
    } catch (err: any) {
      console.warn('[SupabaseService] getMentors exception:', err.message);
      return [];
    }
  }

  public async updateProfile(id: string, updates: Partial<Profile>): Promise<boolean> {
    if (!isSupabaseConfigured) return false;
    try {
      const payload: Record<string, any> = { ...updates, updated_at: new Date().toISOString() };
      if ('avatar_path' in payload && !payload.avatar_path) {
        payload.avatar_path = null;
      }

      for (let attempt = 0; attempt < 6; attempt++) {
        const { error } = await supabase.from('profiles').update(payload).eq('id', id);
        if (!error) return true;

        const missingMatch = error.message.match(/Could not find the '([^']+)' column/i);
        if (missingMatch?.[1] && missingMatch[1] in payload) {
          delete payload[missingMatch[1]];
          continue;
        }
        if (/skills|target_role|github_url|linkedin_url|portfolio_url|schema cache|column/i.test(error.message)) {
          delete payload.skills;
          delete payload.target_role;
          delete payload.github_url;
          delete payload.linkedin_url;
          delete payload.portfolio_url;
          continue;
        }
        console.warn('[SupabaseService] updateProfile error:', error.message);
        return false;
      }
      return false;
    } catch (err: any) {
      console.warn('[SupabaseService] updateProfile exception:', err.message);
      return false;
    }
  }

  public async upsertProfile(profile: Profile): Promise<boolean> {
    if (!isSupabaseConfigured) return false;
    try {
      const payload: Record<string, any> = {
        id: profile.id,
        full_name: profile.full_name,
        email: profile.email?.trim() || null,
        role: profile.role,
        avatar_path: profile.avatar_path || null,
        headline: profile.headline || null,
        bio: profile.bio || null,
        institution: profile.institution || 'Atria Institute of Technology',
        department: profile.department,
        graduation_year: profile.graduation_year || 2026,
        location: profile.location || null,
        linkedin_url: profile.linkedin_url || null,
        github_url: profile.github_url || null,
        portfolio_url: profile.portfolio_url || null,
        profile_visibility: profile.profile_visibility || 'public',
        profile_completion: profile.profile_completion ?? 75,
        account_status: profile.account_status || 'active',
        created_at: profile.created_at || new Date().toISOString(),
        updated_at: new Date().toISOString(),
      };

      for (let attempt = 0; attempt < 6; attempt++) {
        const { error } = await supabase.from('profiles').upsert(payload);
        if (!error) return true;

        const missingMatch = error.message.match(/Could not find the '([^']+)' column/i);
        if (missingMatch?.[1] && missingMatch[1] in payload) {
          delete payload[missingMatch[1]];
          continue;
        }
        console.warn('[SupabaseService] upsertProfile error:', error.message);
        return false;
      }
      return false;
    } catch (err: any) {
      console.warn('[SupabaseService] upsertProfile exception:', err.message);
      return false;
    }
  }

  private async upsertWithColumnFallback(
    table: string,
    initialPayload: Record<string, any>,
    maxRetries = 6
  ): Promise<boolean> {
    if (!isSupabaseConfigured) return false;
    try {
      const payload: Record<string, any> = { ...initialPayload };
      for (let attempt = 0; attempt < maxRetries; attempt++) {
        const { error } = await supabase.from(table).upsert(payload);
        if (!error) return true;

        const missingMatch = error.message.match(/Could not find the '([^']+)' column/i);
        if (missingMatch?.[1] && missingMatch[1] in payload) {
          delete payload[missingMatch[1]];
          continue;
        }
        console.warn(`[SupabaseService] ${table} upsert error:`, error.message);
        return false;
      }
      return false;
    } catch (err: any) {
      console.warn(`[SupabaseService] ${table} upsert exception:`, err.message);
      return false;
    }
  }

  public async upsertMentorProfile(mp: MentorProfile): Promise<boolean> {
    return this.upsertWithColumnFallback('mentor_profiles', {
      profile_id: mp.profile_id,
      current_company: mp.current_company,
      designation: mp.designation,
      industry: mp.industry,
      years_of_experience: mp.years_of_experience ?? 1,
      expertise: mp.expertise || [],
      skills: mp.skills || [],
      mentoring_topics: mp.mentoring_topics || [],
      availability: mp.availability,
      maximum_active_mentees: mp.maximum_active_mentees ?? 5,
      verification_status: mp.verification_status,
      verification_notes: mp.verification_notes || null,
      verified_at: mp.verified_at || null,
      average_rating: mp.average_rating ?? 0,
      total_reviews: mp.total_reviews ?? 0,
      total_sessions_completed: mp.total_sessions_completed ?? 0,
      created_at: mp.created_at || new Date().toISOString(),
      updated_at: new Date().toISOString(),
    });
  }

  public async deleteUser(userId: string): Promise<boolean> {
    if (!isSupabaseConfigured) return false;
    try {
      await supabase.from('mentor_profiles').delete().eq('profile_id', userId);
      const { error } = await supabase.from('profiles').delete().eq('id', userId);
      if (error) {
        console.warn('[SupabaseService] deleteUser error:', error.message);
        return false;
      }
      return true;
    } catch (err: any) {
      console.warn('[SupabaseService] deleteUser exception:', err.message);
      return false;
    }
  }

  // --------------------------------------------------------------------------
  // COMMUNITY POSTS & FEED
  // --------------------------------------------------------------------------
  public async getPosts(): Promise<CommunityPost[]> {
    if (!isSupabaseConfigured) return [];
    try {
      const { data, error } = await supabase
        .from('community_posts')
        .select(`
          *,
          author:profiles(*)
        `)
        .order('created_at', { ascending: false });

      if (error) {
        console.warn('[SupabaseService] getPosts error:', error.message);
        return [];
      }
      return (data as CommunityPost[]) || [];
    } catch (err: any) {
      console.warn('[SupabaseService] getPosts exception:', err.message);
      return [];
    }
  }

  public async createPost(params: {
    id?: string;
    author_id: string;
    content: string;
    media_url?: string;
    post_type?: string;
  }): Promise<CommunityPost | null> {
    if (!isSupabaseConfigured) return null;
    try {
      const newId = params.id || crypto.randomUUID();
      const newPost = {
        id: newId,
        author_id: params.author_id,
        content: params.content,
        media_url: params.media_url || null,
        post_type: params.post_type || 'general',
        likes_count: 0,
        comments_count: 0,
        created_at: new Date().toISOString(),
        updated_at: new Date().toISOString(),
      };

      const { data, error } = await supabase
        .from('community_posts')
        .insert(newPost)
        .select(`*, author:profiles(*)`)
        .single();

      if (error) {
        console.warn('[SupabaseService] createPost error:', error.message);
        return null;
      }
      return data as CommunityPost;
    } catch (err: any) {
      console.warn('[SupabaseService] createPost exception:', err.message);
      return null;
    }
  }

  public async togglePostLike(
    postId: string,
    userId: string,
    _reaction: LinkedInReactionType = 'like'
  ): Promise<{ liked: boolean; newCount: number }> {
    if (!isSupabaseConfigured) return { liked: true, newCount: 1 };
    try {
      // Check if existing like exists
      const { data: existing } = await supabase
        .from('post_likes')
        .select('id')
        .eq('post_id', postId)
        .eq('user_id', userId)
        .maybeSingle();

      if (existing) {
        // Remove like
        await supabase.from('post_likes').delete().eq('id', existing.id);
        const { data: p } = await supabase
          .from('community_posts')
          .select('likes_count')
          .eq('id', postId)
          .single();
        return { liked: false, newCount: p?.likes_count ?? 0 };
      } else {
        // Add like
        await supabase.from('post_likes').insert({
          id: crypto.randomUUID(),
          post_id: postId,
          user_id: userId,
          created_at: new Date().toISOString(),
        });
        const { data: p } = await supabase
          .from('community_posts')
          .select('likes_count')
          .eq('id', postId)
          .single();
        return { liked: true, newCount: p?.likes_count ?? 1 };
      }
    } catch (err: any) {
      console.warn('[SupabaseService] togglePostLike exception:', err.message);
      return { liked: true, newCount: 1 };
    }
  }

  public async addPostComment(
    postId: string,
    authorId: string,
    content: string
  ): Promise<any | null> {
    if (!isSupabaseConfigured) return null;
    try {
      const { data, error } = await supabase
        .from('post_comments')
        .insert({
          id: crypto.randomUUID(),
          post_id: postId,
          author_id: authorId,
          content,
          created_at: new Date().toISOString(),
        })
        .select('*, author:profiles(*)')
        .single();

      if (error) {
        console.warn('[SupabaseService] addPostComment error:', error.message);
        return null;
      }
      return data;
    } catch (err: any) {
      console.warn('[SupabaseService] addPostComment exception:', err.message);
      return null;
    }
  }

  // --------------------------------------------------------------------------
  // JOBS & OPPORTUNITIES
  // --------------------------------------------------------------------------
  public async getOpportunities(): Promise<Opportunity[]> {
    if (!isSupabaseConfigured) return [];
    try {
      const { data, error } = await supabase
        .from('opportunities')
        .select('*, poster:profiles(*)')
        .order('created_at', { ascending: false });

      if (error) {
        console.warn('[SupabaseService] getOpportunities error:', error.message);
        return [];
      }
      return (data as Opportunity[]) || [];
    } catch (err: any) {
      console.warn('[SupabaseService] getOpportunities exception:', err.message);
      return [];
    }
  }

  public async createOpportunity(opp: {
    id?: string;
    title: string;
    company: string;
    description: string;
    opportunity_type: string;
    location: string;
    work_mode: string;
    required_skills: string[];
    application_url: string;
    posted_by: string;
    moderation_status?: string;
  }): Promise<Opportunity | null> {
    if (!isSupabaseConfigured) return null;
    try {
      const newId = opp.id || crypto.randomUUID();
      const { data, error } = await supabase
        .from('opportunities')
        .insert({
          id: newId,
          title: opp.title,
          company: opp.company,
          description: opp.description,
          opportunity_type: opp.opportunity_type,
          location: opp.location,
          work_mode: opp.work_mode,
          required_skills: opp.required_skills,
          application_url: opp.application_url,
          posted_by: opp.posted_by,
          moderation_status: opp.moderation_status || 'approved',
          created_at: new Date().toISOString(),
          updated_at: new Date().toISOString(),
        })
        .select('*, poster:profiles(*)')
        .single();

      if (error) {
        console.warn('[SupabaseService] createOpportunity error:', error.message);
        return null;
      }
      return data as Opportunity;
    } catch (err: any) {
      console.warn('[SupabaseService] createOpportunity exception:', err.message);
      return null;
    }
  }

  // --------------------------------------------------------------------------
  // CAMPUS EVENTS
  // --------------------------------------------------------------------------
  public async getEvents(): Promise<EventItem[]> {
    if (!isSupabaseConfigured) return [];
    try {
      const { data, error } = await supabase
        .from('events')
        .select('*')
        .order('starts_at', { ascending: true });

      if (error) {
        console.warn('[SupabaseService] getEvents error:', error.message);
        return [];
      }
      return (data as EventItem[]) || [];
    } catch (err: any) {
      console.warn('[SupabaseService] getEvents exception:', err.message);
      return [];
    }
  }

  public async upsertEvent(ev: EventItem): Promise<boolean> {
    if (!isSupabaseConfigured) return false;
    try {
      const { error } = await supabase.from('events').upsert({
        id: ev.id,
        title: ev.title,
        description: ev.description,
        category: ev.category,
        starts_at: ev.starts_at,
        ends_at: ev.ends_at,
        timezone: ev.timezone || 'IST',
        location: ev.location,
        meeting_url: ev.meeting_url || null,
        capacity: ev.capacity ?? 100,
        registered_count: ev.registered_count ?? 0,
        organizer_id: ev.organizer_id,
        status: ev.status || 'published',
        created_at: ev.created_at || new Date().toISOString(),
        updated_at: new Date().toISOString(),
      });
      if (error) {
        console.warn('[SupabaseService] upsertEvent error:', error.message);
        return false;
      }
      return true;
    } catch (err: any) {
      console.warn('[SupabaseService] upsertEvent exception:', err.message);
      return false;
    }
  }

  public async deleteEvent(eventId: string): Promise<boolean> {
    if (!isSupabaseConfigured) return false;
    try {
      const { error } = await supabase.from('events').delete().eq('id', eventId);
      if (error) console.warn('[SupabaseService] deleteEvent error:', error.message);
      return !error;
    } catch {
      return false;
    }
  }

  public async deletePost(postId: string): Promise<boolean> {
    if (!isSupabaseConfigured) return false;
    try {
      const { error } = await supabase.from('community_posts').delete().eq('id', postId);
      if (error) console.warn('[SupabaseService] deletePost error:', error.message);
      return !error;
    } catch {
      return false;
    }
  }

  public async updateOpportunityStatus(id: string, moderation_status: string): Promise<boolean> {
    if (!isSupabaseConfigured) return false;
    try {
      const { error } = await supabase
        .from('opportunities')
        .update({ moderation_status, updated_at: new Date().toISOString() })
        .eq('id', id);
      if (error) console.warn('[SupabaseService] updateOpportunityStatus error:', error.message);
      return !error;
    } catch {
      return false;
    }
  }

  public async upsertMentorshipRequest(req: MentorshipRequest): Promise<boolean> {
    return this.upsertWithColumnFallback('mentorship_requests', {
      id: req.id,
      student_id: req.student_id,
      mentor_id: req.mentor_id,
      topic: req.topic,
      description: req.description,
      preferred_start_at: req.preferred_start_at,
      status: req.status,
      mentor_response: req.mentor_response || null,
      created_at: req.created_at || new Date().toISOString(),
      updated_at: new Date().toISOString(),
    });
  }

  public async upsertMentorshipSession(sess: MentorshipSession): Promise<boolean> {
    return this.upsertWithColumnFallback('mentorship_sessions', {
      id: sess.id,
      request_id: sess.request_id,
      student_id: sess.student_id,
      mentor_id: sess.mentor_id,
      title: sess.title,
      start_at: sess.start_at,
      end_at: sess.end_at,
      timezone: sess.timezone || 'UTC',
      meeting_method: sess.meeting_method,
      meeting_url: sess.meeting_url || null,
      location_description: sess.location_description || null,
      status: sess.status,
      completed_at: sess.completed_at || null,
      created_at: sess.created_at || new Date().toISOString(),
      updated_at: new Date().toISOString(),
    });
  }

  public async upsertConversation(conv: Conversation): Promise<boolean> {
    if (!isSupabaseConfigured) return false;
    try {
      const isUuid = (v?: string) => !!v && /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(v);
      const { error } = await supabase.from('conversations').upsert({
        id: conv.id,
        mentorship_request_id: isUuid(conv.mentorship_request_id) ? conv.mentorship_request_id : null,
        student_id: conv.student_id,
        mentor_id: conv.mentor_id,
        last_message_at: conv.last_message_at || new Date().toISOString(),
        created_at: conv.created_at || new Date().toISOString(),
      });
      if (error) console.warn('[SupabaseService] upsertConversation error:', error.message);
      return !error;
    } catch {
      return false;
    }
  }

  // Note: Unauthenticated client-side clearAllCloudData() intentionally removed for production safety.

  // --------------------------------------------------------------------------
  // USER PREFERENCES & ATOMIC MENTORSHIP RPCs
  // --------------------------------------------------------------------------
  public async getUserPreferences(userId: string): Promise<any | null> {
    if (!isSupabaseConfigured) return null;
    try {
      const { data, error } = await supabase
        .from('user_preferences')
        .select('*')
        .eq('user_id', userId)
        .maybeSingle();
      if (error) return null;
      return data;
    } catch {
      return null;
    }
  }

  public async upsertUserPreferences(prefs: {
    user_id: string;
    theme: 'light' | 'dark' | 'system';
    profile_visibility: 'public' | 'network' | 'private';
    email_notifications: boolean;
    session_reminders: boolean;
    opportunity_alerts: boolean;
    weekly_digest?: boolean;
  }): Promise<boolean> {
    if (!isSupabaseConfigured) return false;
    try {
      const { error } = await supabase.from('user_preferences').upsert({
        ...prefs,
        updated_at: new Date().toISOString(),
      });
      if (error) console.warn('[SupabaseService] upsertUserPreferences error:', error.message);
      return !error;
    } catch {
      return false;
    }
  }

  public async bookSessionAtomic(params: {
    request_id: string;
    title: string;
    start_at: string;
    end_at: string;
    meeting_method?: string;
    meeting_url?: string;
    agenda?: string;
  }): Promise<{ success: boolean; session_id?: string; error?: string }> {
    if (!isSupabaseConfigured) return { success: false, error: 'Supabase not configured' };
    try {
      const { data, error } = await supabase.rpc('book_mentorship_session_atomic', {
        p_request_id: params.request_id,
        p_title: params.title,
        p_start_at: params.start_at,
        p_end_at: params.end_at,
        p_meeting_method: params.meeting_method || 'google_meet',
        p_meeting_url: params.meeting_url || null,
        p_agenda: params.agenda || null,
      });
      if (error) return { success: false, error: error.message };
      return { success: true, session_id: data?.session_id };
    } catch (err: any) {
      return { success: false, error: err?.message || 'Booking RPC failed' };
    }
  }

  // --------------------------------------------------------------------------
  // SECURE VALIDATED FILE UPLOADS (Supabase Storage)
  // --------------------------------------------------------------------------
  public async validateAndUploadFile(
    bucket: 'avatars' | 'resumes' | 'project-attachments' | 'event-media' | 'community-media',
    userId: string,
    file: File
  ): Promise<{ path?: string; publicUrl?: string; error?: string }> {
    const allowedByBucket: Record<string, { maxBytes: number; mimes: string[] }> = {
      avatars: { maxBytes: 3 * 1024 * 1024, mimes: ['image/jpeg', 'image/png', 'image/webp'] },
      resumes: {
        maxBytes: 10 * 1024 * 1024,
        mimes: [
          'application/pdf',
          'application/msword',
          'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
        ],
      },
      'project-attachments': {
        maxBytes: 10 * 1024 * 1024,
        mimes: ['image/jpeg', 'image/png', 'image/webp', 'application/pdf'],
      },
      'event-media': { maxBytes: 5 * 1024 * 1024, mimes: ['image/jpeg', 'image/png', 'image/webp'] },
      'community-media': { maxBytes: 5 * 1024 * 1024, mimes: ['image/jpeg', 'image/png', 'image/webp'] },
    };

    const rules = allowedByBucket[bucket];
    if (!rules) return { error: 'Unsupported upload bucket.' };
    if (file.size > rules.maxBytes) {
      return { error: `File exceeds ${(rules.maxBytes / (1024 * 1024)).toFixed(0)}MB size limit.` };
    }
    if (!rules.mimes.includes(file.type)) {
      return { error: `Unsupported file type "${file.type}".` };
    }
    if (!isSupabaseConfigured) {
      return { error: 'Cloud storage requires live Supabase configuration.' };
    }

    const cleanName = file.name.replace(/[^a-zA-Z0-9._-]/g, '_');
    const storagePath = `${userId}/${Date.now()}_${cleanName}`;

    try {
      const { error } = await supabase.storage.from(bucket).upload(storagePath, file, {
        upsert: false,
        contentType: file.type,
      });
      if (error) return { error: error.message };

      if (bucket === 'resumes') {
        const { data: signed } = await supabase.storage.from(bucket).createSignedUrl(storagePath, 3600);
        return { path: storagePath, publicUrl: signed?.signedUrl };
      }

      const { data: pub } = supabase.storage.from(bucket).getPublicUrl(storagePath);
      return { path: storagePath, publicUrl: pub?.publicUrl };
    } catch (err: any) {
      return { error: err?.message || 'File upload failed.' };
    }
  }

  // --------------------------------------------------------------------------
  // REALTIME MESSAGES
  // --------------------------------------------------------------------------
  public async getMessages(conversationId: string): Promise<any[]> {
    if (!isSupabaseConfigured) return [];
    try {
      const { data, error } = await supabase
        .from('messages')
        .select('*, sender:profiles(*)')
        .eq('conversation_id', conversationId)
        .order('created_at', { ascending: true });

      if (error) {
        console.warn('[SupabaseService] getMessages error:', error.message);
        return [];
      }
      return (data || []).map((row: any) => ({
        ...row,
        body: row.body ?? row.content ?? '',
      }));
    } catch (err: any) {
      console.warn('[SupabaseService] getMessages exception:', err.message);
      return [];
    }
  }

  private async sendBroadcast(channelName: string, event: string, payload: Record<string, any>) {
    if (!isSupabaseConfigured) return;
    try {
      const ch = supabase.channel(channelName, {
        config: { broadcast: { self: false } },
      });
      await new Promise<void>((resolve) => {
        const timer = setTimeout(resolve, 900);
        ch.subscribe((status) => {
          if (status === 'SUBSCRIBED') {
            clearTimeout(timer);
            resolve();
          }
        });
      });
      await ch.send({ type: 'broadcast', event, payload });
      setTimeout(() => {
        void supabase.removeChannel(ch);
      }, 1000);
    } catch {
      // Realtime broadcast best-effort
    }
  }

  public async sendMessage(params: {
    id?: string;
    conversation_id: string;
    sender_id: string;
    recipient_id?: string;
    content: string;
    created_at?: string;
    conversation?: Conversation;
  }): Promise<any | null> {
    if (!isSupabaseConfigured) return null;
    const msgId = params.id && isValidUuid(params.id) ? params.id : crypto.randomUUID();
    const createdAt = params.created_at || new Date().toISOString();

    const broadcastPayload = {
      id: msgId,
      conversation_id: params.conversation_id,
      sender_id: params.sender_id,
      recipient_id: params.recipient_id,
      body: params.content,
      created_at: createdAt,
      conversation: params.conversation,
    };

    // Broadcast live across devices/tabs immediately so chat never stalls
    void this.sendBroadcast(`dreamconnect_dm_${params.conversation_id}`, 'dm_message', broadcastPayload);
    if (params.recipient_id && params.recipient_id !== params.sender_id) {
      void this.sendBroadcast(`dreamconnect_inbox_${params.recipient_id}`, 'dm_message', broadcastPayload);
    }

    try {
      if (params.conversation) {
        await this.upsertConversation(params.conversation);
      }

      const { data, error } = await supabase
        .from('messages')
        .insert({
          id: msgId,
          conversation_id: params.conversation_id,
          sender_id: params.sender_id,
          body: params.content,
          created_at: createdAt,
        })
        .select('*')
        .single();

      if (error) {
        console.warn('[SupabaseService] sendMessage error:', error.message);
        return null;
      }
      return data;
    } catch (err: any) {
      console.warn('[SupabaseService] sendMessage exception:', err.message);
      return null;
    }
  }

  // --------------------------------------------------------------------------
  // FULL USER-SCOPED & CORE SYNC HELPERS (ATRIA 2.0 POST-LOGIN HYDRATION)
  // --------------------------------------------------------------------------
  public async getMentorshipRequests(userId?: string): Promise<MentorshipRequest[]> {
    if (!isSupabaseConfigured) return [];
    try {
      let query = supabase
        .from('mentorship_requests')
        .select('*')
        .order('created_at', { ascending: false });
      if (isValidUuid(userId)) {
        query = query.or(`student_id.eq.${userId},mentor_id.eq.${userId}`);
      }
      const { data, error } = await query;
      if (error) return [];
      return (data as MentorshipRequest[]) || [];
    } catch {
      return [];
    }
  }

  public async getMentorshipSessions(userId?: string): Promise<MentorshipSession[]> {
    if (!isSupabaseConfigured) return [];
    try {
      let query = supabase
        .from('mentorship_sessions')
        .select('*')
        .order('start_at', { ascending: false });
      if (isValidUuid(userId)) {
        query = query.or(`student_id.eq.${userId},mentor_id.eq.${userId}`);
      }
      const { data, error } = await query;
      if (error) return [];
      return (data as MentorshipSession[]) || [];
    } catch {
      return [];
    }
  }

  public async getConnectionsForUser(userId: string): Promise<LinkedInConnection[]> {
    if (!isSupabaseConfigured || !isValidUuid(userId)) return [];
    try {
      const { data, error } = await supabase
        .from('user_connections')
        .select('*')
        .or(`requester_id.eq.${userId},receiver_id.eq.${userId}`)
        .order('created_at', { ascending: false });
      if (error) return [];
      return (data as LinkedInConnection[]) || [];
    } catch {
      return [];
    }
  }

  public async upsertConnection(conn: LinkedInConnection, notifyTargetUserId?: string): Promise<boolean> {
    if (!isSupabaseConfigured) return false;

    const targetId = notifyTargetUserId;
    if (targetId) {
      void this.sendBroadcast(`dreamconnect_inbox_${targetId}`, 'connection_update', {
        ...conn,
      });
    }

    if (!isValidUuid(conn.requester_id) || !isValidUuid(conn.receiver_id)) return false;
    try {
      const connId = isValidUuid(conn.id) ? conn.id : crypto.randomUUID();
      const { error } = await supabase.from('user_connections').upsert({
        id: connId,
        requester_id: conn.requester_id,
        receiver_id: conn.receiver_id,
        status: conn.status,
        note: conn.note || null,
        created_at: conn.created_at || new Date().toISOString(),
        updated_at: new Date().toISOString(),
      });
      if (error) {
        console.warn('[SupabaseService] upsertConnection error:', error.message);
        return false;
      }
      return true;
    } catch {
      return false;
    }
  }

  public async deleteConnection(connectionId: string, notifyUserId?: string): Promise<boolean> {
    if (!isSupabaseConfigured) return false;
    if (notifyUserId) {
      void this.sendBroadcast(`dreamconnect_inbox_${notifyUserId}`, 'connection_removed', {
        id: connectionId,
      });
    }
    if (!isValidUuid(connectionId)) return false;
    try {
      const { error } = await supabase.from('user_connections').delete().eq('id', connectionId);
      return !error;
    } catch {
      return false;
    }
  }

  public async createCallInvite(params: {
    id: string;
    room_id: string;
    caller_id: string;
    callee_id: string;
    mode: 'audio' | 'video';
  }): Promise<boolean> {
    if (!isSupabaseConfigured || !isValidUuid(params.caller_id) || !isValidUuid(params.callee_id)) {
      return false;
    }
    try {
      const { error } = await supabase.from('call_invites').upsert({
        id: params.id,
        room_id: params.room_id,
        caller_id: params.caller_id,
        callee_id: params.callee_id,
        mode: params.mode,
        status: 'ringing',
        created_at: new Date().toISOString(),
        updated_at: new Date().toISOString(),
      });
      return !error;
    } catch {
      return false;
    }
  }

  public async updateCallInviteStatus(
    callId: string,
    status: 'ringing' | 'accepted' | 'declined' | 'ended' | 'missed'
  ): Promise<boolean> {
    if (!isSupabaseConfigured || !isValidUuid(callId)) return false;
    try {
      const { error } = await supabase
        .from('call_invites')
        .update({ status, updated_at: new Date().toISOString() })
        .eq('id', callId);
      return !error;
    } catch {
      return false;
    }
  }

  public async getPendingCallInvitesForUser(userId: string): Promise<any[]> {
    if (!isSupabaseConfigured || !isValidUuid(userId)) return [];
    try {
      const threeMinutesAgo = new Date(Date.now() - 3 * 60 * 1000).toISOString();
      const { data, error } = await supabase
        .from('call_invites')
        .select('*')
        .eq('callee_id', userId)
        .eq('status', 'ringing')
        .gte('created_at', threeMinutesAgo)
        .order('created_at', { ascending: false })
        .limit(1);
      if (error) return [];
      return data || [];
    } catch {
      return [];
    }
  }

  public async getConversationsForUser(userId: string): Promise<Conversation[]> {
    if (!isSupabaseConfigured || !isValidUuid(userId)) return [];
    try {
      const { data, error } = await supabase
        .from('conversations')
        .select('*')
        .or(`student_id.eq.${userId},mentor_id.eq.${userId}`)
        .order('last_message_at', { ascending: false });
      if (error) return [];
      return (data as Conversation[]) || [];
    } catch {
      return [];
    }
  }

  public async getMessagesForConversations(conversationIds: string[]): Promise<Message[]> {
    if (!isSupabaseConfigured || conversationIds.length === 0) return [];
    const validIds = conversationIds.filter(isValidUuid);
    if (validIds.length === 0) return [];
    try {
      const { data, error } = await supabase
        .from('messages')
        .select('*')
        .in('conversation_id', validIds)
        .order('created_at', { ascending: true });
      if (error) return [];
      return ((data as any[]) || []).map((row) => ({
        ...row,
        body: row.body ?? row.content ?? '',
      }));
    } catch {
      return [];
    }
  }

  public async getNotificationsForUser(userId: string): Promise<Notification[]> {
    if (!isSupabaseConfigured || !isValidUuid(userId)) return [];
    try {
      const { data, error } = await supabase
        .from('notifications')
        .select('*')
        .eq('recipient_id', userId)
        .order('created_at', { ascending: false })
        .limit(50);
      if (error) return [];
      return (data as Notification[]) || [];
    } catch {
      return [];
    }
  }

  public async upsertNotification(notif: Notification): Promise<boolean> {
    if (!isSupabaseConfigured || !isValidUuid(notif.recipient_id)) return false;
    const allowedTypes = new Set([
      'request_received',
      'request_accepted',
      'request_declined',
      'session_scheduled',
      'session_cancelled',
      'new_message',
      'opportunity_approved',
      'opportunity_rejected',
      'event_reminder',
      'mentor_approved',
      'feedback_received',
      'announcement',
      'connection_request',
      'connection_accepted',
    ]);
    const safeType = allowedTypes.has(notif.type) ? notif.type : 'announcement';

    // Always broadcast live to recipient's inbox so notifications appear instantaneously
    void this.sendBroadcast(`dreamconnect_inbox_${notif.recipient_id}`, 'notification_received', {
      ...notif,
      type: notif.type || safeType,
    });

    try {
      const { error } = await supabase.from('notifications').upsert({
        id: isValidUuid(notif.id) ? notif.id : crypto.randomUUID(),
        recipient_id: notif.recipient_id,
        type: safeType,
        title: notif.title,
        body: notif.body,
        related_entity_type: notif.related_entity_type || null,
        related_entity_id: isValidUuid(notif.related_entity_id) ? notif.related_entity_id : null,
        read_at: notif.read_at || null,
        created_at: notif.created_at || new Date().toISOString(),
      });
      return !error;
    } catch {
      return false;
    }
  }

  public async markNotificationRead(notificationId: string): Promise<boolean> {
    if (!isSupabaseConfigured || !isValidUuid(notificationId)) return false;
    try {
      const { error } = await supabase
        .from('notifications')
        .update({ read_at: new Date().toISOString() })
        .eq('id', notificationId);
      return !error;
    } catch {
      return false;
    }
  }

  public async getFeedback(): Promise<FeedbackItem[]> {
    if (!isSupabaseConfigured) return [];
    try {
      const { data, error } = await supabase
        .from('feedback')
        .select('*')
        .order('created_at', { ascending: false });
      if (error) return [];
      return (data as FeedbackItem[]) || [];
    } catch {
      return [];
    }
  }

  public async upsertFeedback(fb: FeedbackItem): Promise<boolean> {
    if (!isSupabaseConfigured) return false;
    try {
      const { error } = await supabase.from('feedback').upsert({
        id: isValidUuid(fb.id) ? fb.id : crypto.randomUUID(),
        session_id: fb.session_id,
        student_id: fb.student_id,
        mentor_id: fb.mentor_id,
        rating: fb.rating,
        review: fb.review,
        moderation_status: fb.moderation_status || 'approved',
        created_at: fb.created_at || new Date().toISOString(),
      });
      return !error;
    } catch {
      return false;
    }
  }

  public async getTasksForUser(userId: string): Promise<StudentTask[]> {
    if (!isSupabaseConfigured || !isValidUuid(userId)) return [];
    try {
      const { data, error } = await supabase
        .from('tasks')
        .select('*')
        .eq('user_id', userId)
        .order('created_at', { ascending: false });
      if (error) return [];
      return (data as StudentTask[]) || [];
    } catch {
      return [];
    }
  }

  public async upsertTask(task: StudentTask): Promise<boolean> {
    if (!isSupabaseConfigured || !isValidUuid(task.user_id)) return false;
    try {
      const { error } = await supabase.from('tasks').upsert({
        id: task.id,
        user_id: task.user_id,
        title: task.title,
        description: task.description || null,
        priority: task.priority,
        status: task.status,
        due_date: task.due_date || null,
        category: task.category,
        tags: task.tags || [],
        subtasks: task.subtasks || [],
        assigned_by_mentor_id: isValidUuid(task.assigned_by_mentor_id) ? task.assigned_by_mentor_id : null,
        mentor_name: task.mentor_name || null,
        created_at: task.created_at || new Date().toISOString(),
        updated_at: new Date().toISOString(),
      });
      return !error;
    } catch {
      return false;
    }
  }

  public async deleteTask(taskId: string): Promise<boolean> {
    if (!isSupabaseConfigured) return false;
    try {
      const { error } = await supabase.from('tasks').delete().eq('id', taskId);
      return !error;
    } catch {
      return false;
    }
  }

  public async getGoalsForUser(userId: string): Promise<CareerGoal[]> {
    if (!isSupabaseConfigured || !isValidUuid(userId)) return [];
    try {
      const { data, error } = await supabase
        .from('career_goals')
        .select('*')
        .eq('user_id', userId)
        .order('created_at', { ascending: false });
      if (error) return [];
      return (data as CareerGoal[]) || [];
    } catch {
      return [];
    }
  }

  public async upsertGoal(goal: CareerGoal): Promise<boolean> {
    if (!isSupabaseConfigured || !isValidUuid(goal.user_id)) return false;
    try {
      const { error } = await supabase.from('career_goals').upsert({
        id: goal.id,
        user_id: goal.user_id,
        title: goal.title,
        description: goal.description || null,
        timeframe: goal.timeframe,
        progress: goal.progress,
        target_date: goal.target_date || null,
        milestones: goal.milestones || [],
        shared_with_mentor: goal.shared_with_mentor,
        status: goal.status,
        created_at: goal.created_at || new Date().toISOString(),
      });
      return !error;
    } catch {
      return false;
    }
  }

  public async deleteGoal(goalId: string): Promise<boolean> {
    if (!isSupabaseConfigured) return false;
    try {
      const { error } = await supabase.from('career_goals').delete().eq('id', goalId);
      return !error;
    } catch {
      return false;
    }
  }

  public async getRoadmapForUser(userId: string): Promise<CareerRoadmap | null> {
    if (!isSupabaseConfigured || !isValidUuid(userId)) return null;
    try {
      const { data, error } = await supabase
        .from('career_roadmaps')
        .select('*')
        .eq('user_id', userId)
        .maybeSingle();
      if (error || !data) return null;
      return data as CareerRoadmap;
    } catch {
      return null;
    }
  }

  public async upsertRoadmap(roadmap: CareerRoadmap): Promise<boolean> {
    if (!isSupabaseConfigured || !isValidUuid(roadmap.user_id)) return false;
    try {
      const { error } = await supabase.from('career_roadmaps').upsert(
        {
          id: roadmap.id,
          user_id: roadmap.user_id,
          target_career: roadmap.target_career,
          current_skills: roadmap.current_skills || [],
          estimated_duration_months: roadmap.estimated_duration_months || 6,
          milestones: roadmap.milestones || [],
          created_at: roadmap.created_at || new Date().toISOString(),
          updated_at: new Date().toISOString(),
        },
        { onConflict: 'user_id' }
      );
      return !error;
    } catch {
      return false;
    }
  }

  public async getApplicationsForUser(userId: string): Promise<JobApplicationTracker[]> {
    if (!isSupabaseConfigured || !isValidUuid(userId)) return [];
    try {
      const { data, error } = await supabase
        .from('opportunity_applications')
        .select('*')
        .eq('user_id', userId)
        .order('created_at', { ascending: false });
      if (error) return [];
      return (data as JobApplicationTracker[]) || [];
    } catch {
      return [];
    }
  }

  public async upsertApplication(app: JobApplicationTracker): Promise<boolean> {
    if (!isSupabaseConfigured || !isValidUuid(app.user_id) || !isValidUuid(app.id)) return false;
    try {
      const { error } = await supabase.from('opportunity_applications').upsert({
        id: app.id,
        user_id: app.user_id,
        opportunity_id: isValidUuid(app.opportunity_id) ? app.opportunity_id : null,
        company: app.company,
        position: app.position,
        location: app.location || null,
        stage: app.stage,
        applied_date: app.applied_date || null,
        interview_date: app.interview_date || null,
        notes: app.notes || null,
        created_at: app.created_at || new Date().toISOString(),
        updated_at: new Date().toISOString(),
      });
      return !error;
    } catch {
      return false;
    }
  }

  public async deleteApplication(appId: string): Promise<boolean> {
    if (!isSupabaseConfigured || !isValidUuid(appId)) return false;
    try {
      const { error } = await supabase.from('opportunity_applications').delete().eq('id', appId);
      return !error;
    } catch {
      return false;
    }
  }

  public async getActionItemsForUser(userId: string): Promise<MentorshipActionItem[]> {
    if (!isSupabaseConfigured || !isValidUuid(userId)) return [];
    try {
      const { data, error } = await supabase
        .from('mentorship_action_items')
        .select('*')
        .or(`student_id.eq.${userId},mentor_id.eq.${userId}`)
        .order('created_at', { ascending: false });
      if (error) return [];
      return (data as MentorshipActionItem[]) || [];
    } catch {
      return [];
    }
  }

  public async upsertActionItem(item: MentorshipActionItem): Promise<boolean> {
    if (!isSupabaseConfigured || !isValidUuid(item.id) || !isValidUuid(item.student_id) || !isValidUuid(item.mentor_id)) {
      return false;
    }
    try {
      const { error } = await supabase.from('mentorship_action_items').upsert({
        id: item.id,
        session_id: isValidUuid(item.session_id) ? item.session_id : null,
        student_id: item.student_id,
        mentor_id: item.mentor_id,
        title: item.title,
        description: item.description || null,
        priority: item.priority,
        status: item.status,
        due_date: item.due_date || null,
        completed_at: item.completed_at || null,
        created_at: item.created_at || new Date().toISOString(),
        updated_at: new Date().toISOString(),
      });
      return !error;
    } catch {
      return false;
    }
  }

  public async getProjects(): Promise<StudentProject[]> {
    if (!isSupabaseConfigured) return [];
    try {
      const { data, error } = await supabase
        .from('student_projects')
        .select('*')
        .order('created_at', { ascending: false });
      if (error) return [];
      return (data as StudentProject[]) || [];
    } catch {
      return [];
    }
  }

  // --------------------------------------------------------------------------
  // SELECTIVE REALTIME SUBSCRIPTIONS (Scoped by entity/recipient)
  // --------------------------------------------------------------------------
  public subscribeToConversationMessages(conversationId: string, onInsert: (msg: any) => void) {
    if (!isSupabaseConfigured) return () => {};
    const pgChannel = supabase
      .channel(`conv_msgs_${conversationId}`)
      .on(
        'postgres_changes',
        {
          event: 'INSERT',
          schema: 'public',
          table: 'messages',
          filter: `conversation_id=eq.${conversationId}`,
        },
        (payload) => onInsert(payload.new)
      )
      .subscribe();

    const broadcastChannel = supabase
      .channel(`dreamconnect_dm_${conversationId}`, {
        config: { broadcast: { self: false } },
      })
      .on('broadcast', { event: 'dm_message' }, ({ payload }) => {
        if (payload) onInsert(payload);
      })
      .subscribe();

    return () => {
      void supabase.removeChannel(pgChannel);
      void supabase.removeChannel(broadcastChannel);
    };
  }

  public subscribeToUserInbox(
    userId: string,
    onMessage: (msg: any) => void,
    onConnection?: (conn: any) => void,
    onNotification?: (notif: any) => void,
    onConnectionRemoved?: (connId: string) => void
  ) {
    if (!isSupabaseConfigured || !userId) return () => {};
    const channel = supabase
      .channel(`dreamconnect_inbox_${userId}`, {
        config: { broadcast: { self: false } },
      })
      .on('broadcast', { event: 'dm_message' }, ({ payload }) => {
        if (payload) onMessage(payload);
      })
      .on('broadcast', { event: 'connection_update' }, ({ payload }) => {
        if (payload && onConnection) onConnection(payload);
      })
      .on('broadcast', { event: 'connection_removed' }, ({ payload }) => {
        if (payload?.id && onConnectionRemoved) onConnectionRemoved(String(payload.id));
      })
      .on('broadcast', { event: 'notification_received' }, ({ payload }) => {
        if (payload && onNotification) onNotification(payload);
      })
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'user_connections' },
        (payload) => {
          if (payload.eventType === 'DELETE') {
            const oldRow = payload.old as any;
            if (oldRow?.id && onConnectionRemoved) onConnectionRemoved(String(oldRow.id));
            return;
          }
          const row = payload.new as any;
          if (row && onConnection && (row.requester_id === userId || row.receiver_id === userId)) {
            onConnection(row);
          }
        }
      )
      .subscribe();

    return () => {
      void supabase.removeChannel(channel);
    };
  }

  public subscribeToProfileChanges(onChange: () => void) {
    if (!isSupabaseConfigured) return () => {};
    const channel = supabase
      .channel(`dreamconnect_profiles_sync_${Date.now()}`)
      .on('postgres_changes', { event: '*', schema: 'public', table: 'profiles' }, () => {
        onChange();
      })
      .subscribe();

    return () => {
      void supabase.removeChannel(channel);
    };
  }

  public subscribeToUserNotifications(userId: string, onInsert: (notif: any) => void) {
    if (!isSupabaseConfigured) return () => {};
    const channel = supabase
      .channel(`user_notifs_${userId}`)
      .on(
        'postgres_changes',
        {
          event: 'INSERT',
          schema: 'public',
          table: 'notifications',
          filter: `recipient_id=eq.${userId}`,
        },
        (payload) => onInsert(payload.new)
      )
      .subscribe();

    return () => {
      void supabase.removeChannel(channel);
    };
  }

  // --------------------------------------------------------------------------
  // REALTIME WEBSOCKET SUBSCRIPTIONS
  // --------------------------------------------------------------------------
  public subscribeToTable(
    table: string,
    onInsert?: (payload: any) => void,
    onUpdate?: (payload: any) => void
  ) {
    if (!isSupabaseConfigured) return () => {};

    const channel = supabase
      .channel(`realtime_${table}_${Date.now()}`)
      .on(
        'postgres_changes',
        { event: 'INSERT', schema: 'public', table },
        (payload) => onInsert?.(payload.new)
      )
      .on(
        'postgres_changes',
        { event: 'UPDATE', schema: 'public', table },
        (payload) => onUpdate?.(payload.new)
      )
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }
}

export const supabaseService = new SupabaseService();
