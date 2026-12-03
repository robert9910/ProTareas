// Filas tal como existen en Supabase (ver supabase/migrations). Solo
// se declaran las columnas que leen los paneles.

export type TaskStatus = "open" | "assigned" | "completed" | "cancelled";
export type ProposalStatus = "pending" | "accepted" | "rejected";
export type PaymentStatus = "pending_review" | "processing" | "approved" | "rejected" | "refunded";

export type TaskRow = {
  id: string;
  student_id: string;
  subject: string;
  description: string;
  budget: number | null;
  due_date: string | null;
  status: TaskStatus;
  file_url: string | null;
  created_at: string;
};

export type ProposalRow = {
  id: string;
  task_id: string;
  advisor_id: string;
  price: number;
  message: string | null;
  status: ProposalStatus;
  created_at: string;
};

export type PaymentRow = {
  id: string;
  task_id: string;
  proposal_id: string;
  status: PaymentStatus;
  amount: number;
  provider?: "manual" | "mercadopago" | null;
  created_at: string;
};

export type ReviewRow = {
  task_id: string;
  advisor_id: string;
  rating: number;
  created_at: string;
};

export type AdvisorProfileRow = {
  user_id: string;
  subjects: string[] | null;
  bio: string | null;
  hourly_rate: number | null;
  rating_avg: number | null;
};

export type MessageRow = {
  id: string;
  task_id: string;
  sender_id: string;
  content: string;
  created_at: string;
};

export type Tone = "open" | "pending" | "progress" | "done" | "muted" | "alert";

/** Evento real (con fecha real) para actividad y notificaciones. */
export type FeedEvent = {
  id: string;
  kind: "task" | "proposal" | "payment" | "message" | "review" | "delivery";
  title: string;
  detail?: string;
  href: string;
  at: string;
  tone: Tone;
};
