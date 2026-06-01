export type LeadStatus =
  | "new"
  | "ai_active"
  | "waiting_lead_reply"
  | "qualified"
  | "meeting_requested"
  | "meeting_pending_human_confirmation"
  | "meeting_confirmed"
  | "human_intervention_required"
  | "human_took_over"
  | "paused"
  | "closed_won"
  | "closed_lost"
  | "not_responded"
  | "invalid_candidate";

export type ScoreLabel = "frio" | "morno" | "quente" | "reuniao_prioritaria";

export type SenderType = "lead" | "ai" | "human" | "system";

export type LeadFormFields = {
  full_name?: string;
  phone_number?: string;
  email?: string;
  role_type?: string;
  decision_involvement?: string;
  company_size?: string;
  main_problem?: string;
  urgency?: string;
  raw_message: string;
};

export type Lead = LeadFormFields & {
  id: string;
  source?: string;
  raw_form_message?: string;
  status: LeadStatus;
  score: number;
  score_label?: ScoreLabel;
  ai_paused: boolean;
  ai_pause_reason?: string;
  assigned_to?: string;
  followup_count: number;
  next_followup_at?: string;
  last_message_at?: string;
  created_at: string;
  updated_at?: string;
};

export type ConversationMessage = {
  id: string;
  conversation_id?: string;
  lead_id: string;
  sender_type: SenderType;
  sender_name?: string;
  content: string;
  whatsapp_message_id?: string;
  created_at: string;
};

export type MeetingStatus =
  | "pending_human_confirmation"
  | "confirmed"
  | "rejected"
  | "cancelled"
  | "rescheduled";

export type MeetingRequest = {
  id: string;
  lead_id: string;
  requested_date: string;
  requested_start_time: string;
  requested_end_time: string;
  timezone: string;
  status: MeetingStatus;
  google_calendar_event_id?: string;
  created_at: string;
};

export type AvailabilityResult = {
  available: boolean;
  reason?: string;
  alternatives?: Array<{
    date: string;
    startTime: string;
    endTime: string;
  }>;
};

export type AiProcessResult = {
  reply: string;
  status: LeadStatus;
  handoff_required: boolean;
  summary: string;
  next_action: string;
};
