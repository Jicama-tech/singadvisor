/**
 * Client-side port of the Next app's `src/app/admin/actions.ts` — the admin
 * mutations. Same exported names, same FormData-in contract, but each now
 * performs its fetch against the Backend's REST endpoints (content domains:
 * Phase 10a modules; landing: the pre-existing landing controller) with the
 * session Bearer token. On success these return { ok: true } (or void for
 * deletes) and the PAGE navigates — the old server actions' redirect() has
 * no SPA equivalent, navigation is the caller's job.
 *
 * The events family (saveEvent etc.) lives with the Events phase — EventForm
 * needs its own full FormData-port alongside it.
 */
import {
  LandingServiceError,
  patchLandingSectionContent,
  patchLandingSectionMove,
  patchLandingSectionVariant,
  patchLandingSectionVisibility,
  uploadLandingMedia,
} from "@/lib/landing-admin-client";
import type { LandingSectionKey, LandingVariant } from "@/lib/landing-client";
import { LANDING_VARIANTS } from "@/lib/landing-client";
import { collectValues, type FormState } from "@/lib/form-state";
import { slugify } from "@/lib/utils";
import {
  EventsServiceError,
  createEvent,
  deleteEvent as deleteEventBackend,
  fetchEventAdmin,
  updateEvent as updateEventBackend,
  uploadEventImage,
} from "@/lib/events-admin-client";
import type {
  PositionedRoundTable,
  PositionedScheduledSpace,
  PositionedSpeakerZone,
  PositionedTable,
  VenueAnnotation,
} from "@/lib/events-client";

const str = (fd: FormData, key: string) => {
  const v = fd.get(key);
  return typeof v === "string" ? v : "";
};
const num = (fd: FormData, key: string, fallback = 0) => {
  const n = Number(str(fd, key));
  return Number.isFinite(n) ? n : fallback;
};
const bool = (fd: FormData, key: string) => str(fd, key) === "true";
const nullable = (fd: FormData, key: string) => {
  const v = str(fd, key);
  return v === "" ? null : v;
};

/**
 * A field the form only renders for some of its choices — the joining details,
 * which follow the course's format. `undefined` means the input was never on
 * screen, which is emphatically not the same as an input the admin cleared:
 * the Backend writes only the keys it is sent, so an omitted key leaves the
 * stored value alone where an empty string clears it. `str` cannot tell the
 * two apart, since both read as "".
 */
const rendered = (fd: FormData, key: string) =>
  fd.has(key) ? str(fd, key).trim() : undefined;

/** Every value submitted under one name, in the order the form submitted them
 * — a checkbox list, where the ticked boxes are separate inputs sharing a
 * `name`. The scalar readers above all go through `fd.get`, which sees only
 * the last of a repeated key, so an array field has to come through here. */
const list = (fd: FormData, key: string) =>
  fd.getAll(key).map(String).filter(Boolean);

/** The Backend now stores these as real arrays (Prisma used JSON strings) —
 * the textarea one-per-line convention stays, only the encoding changes. */
function linesToArray(text: string): string[] {
  return text
    .split("\n")
    .map((line) => line.trim())
    .filter(Boolean);
}

async function sendJson(
  method: string,
  path: string,
  body?: unknown,
): Promise<{ ok: boolean; data: unknown }> {
  let response: Response;
  try {
    response = await fetch(`${__API_URL__}${path}`, {
      method,
      headers: {
        "Content-Type": "application/json",
        ...(sessionStorage.getItem("token")
          ? { Authorization: `Bearer ${sessionStorage.getItem("token")}` }
          : {}),
      },
      ...(body !== undefined ? { body: JSON.stringify(body) } : {}),
    });
  } catch {
    throw new Error("The server is unreachable right now.");
  }
  let data: unknown = {};
  try {
    data = await response.json();
  } catch {
    /* non-JSON body */
  }
  return { ok: response.ok, data };
}

function backendMessage(data: unknown, fallback: string): string {
  if (data && typeof data === "object" && "message" in data) {
    const m = (data as { message: unknown }).message;
    if (Array.isArray(m)) return m.map(String).join(" ");
    if (typeof m === "string") return m;
  }
  return fallback;
}

async function errorState(err: unknown, fd: FormData, fallback: string): Promise<FormState> {
  if (err instanceof Error) {
    return { ok: false, message: err.message || fallback, values: collectValues(fd) };
  }
  return { ok: false, message: fallback, values: collectValues(fd) };
}

// ---------------------------------------------------------------------------
// Trainings
// ---------------------------------------------------------------------------

export async function saveTraining(formData: FormData): Promise<FormState> {
  const id = str(formData, "id") || null;
  const title = str(formData, "title");
  if (!title)
    return { ok: false, errors: { title: "Title is required." }, values: collectValues(formData) };

  const googleClassroomLink = rendered(formData, "googleClassroomLink");
  const venueAddress = rendered(formData, "venueAddress");
  // The rule SaveTrainingDto already enforces, deliberately spelled the same
  // way — case-sensitivity included — so nothing passes here only to come back
  // a 400. Checked at all for the reason saveTrainer checks a LinkedIn URL: a
  // complaint on the field beats a form-level message after a round trip.
  if (googleClassroomLink && !/^https:\/\//.test(googleClassroomLink))
    return {
      ok: false,
      errors: { googleClassroomLink: "Use the full link, starting with https://" },
      values: collectValues(formData),
    };

  const body = {
    title,
    slug: str(formData, "slug") || slugify(title),
    summary: str(formData, "summary"),
    description: str(formData, "description"),
    image: str(formData, "image") || "/Images/Trainingimgae/traing.jpg",
    category: str(formData, "category") || "Student",
    level: str(formData, "level") || "All levels",
    durationHrs: num(formData, "durationHrs", 2),
    format: str(formData, "format") || "In-person",
    // Omitted rather than sent empty when the format did not render it: the
    // Backend's save() writes only the keys present, so an Online course saved
    // today keeps the venue address it had as an In-person one, and vice
    // versa. Sending "" would clear the field the admin never looked at.
    ...(googleClassroomLink !== undefined && { googleClassroomLink }),
    ...(venueAddress !== undefined && { venueAddress }),
    priceCents: Math.round(num(formData, "price") * 100),
    outcomes: linesToArray(str(formData, "outcomes")),
    modules: linesToArray(str(formData, "modules")),
    published: bool(formData, "published"),
    featured: bool(formData, "featured"),
    // sortOrder is deliberately absent rather than sent. The form no longer
    // offers the field, and num() reads a missing one as 0 — Number("") is 0
    // and finite, so the fallback never fires — which would drop every course
    // saved to the top of the public list and flatten the order for the rest.
    // Omitted, the Backend's save() writes only the keys present and leaves
    // the stored value alone; a new course takes the schema default.
    // Ordered: the public page credits the facilitators in the order they
    // arrive, which is the order the form's checkbox list rendered them in.
    // Always sent, so unticking everyone clears the course's credits —
    // exactly what the single `trainerId: null` used to do.
    trainerIds: list(formData, "trainerIds"),
  };

  try {
    const result = id
      ? await sendJson("PATCH", `/trainings/${id}`, body)
      : await sendJson("POST", "/trainings", body);
    if (!result.ok)
      return { ok: false, message: backendMessage(result.data, "Could not save the training."), values: collectValues(formData) };
    return { ok: true };
  } catch (err) {
    return errorState(err, formData, "Could not save the training.");
  }
}

export async function deleteTraining(id: string): Promise<void> {
  await sendJson("DELETE", `/trainings/${id}`);
}

// ---------------------------------------------------------------------------
// Facilitators (the Backend's `trainers`)
// ---------------------------------------------------------------------------

export async function saveTrainer(formData: FormData): Promise<FormState> {
  const id = str(formData, "id") || null;
  const name = str(formData, "name").trim();
  if (!name)
    return { ok: false, errors: { name: "Name is required." }, values: collectValues(formData) };

  const linkedin = str(formData, "linkedin").trim();
  if (linkedin && !/^https?:\/\/\S+\.\S+/i.test(linkedin))
    return {
      ok: false,
      errors: { linkedin: "Use the full profile URL, starting with https://" },
      values: collectValues(formData),
    };

  const body = {
    name,
    title: str(formData, "title"),
    bio: str(formData, "bio"),
    // Already uploaded by the time this submits — the photo field uploads on
    // crop-confirm, as the blog cover image does (see FacilitatorForm).
    photo: str(formData, "photo"),
    linkedin: linkedin || null,
  };

  try {
    const result = id
      ? await sendJson("PATCH", `/trainers/${id}`, body)
      : await sendJson("POST", "/trainers", body);
    if (!result.ok)
      return { ok: false, message: backendMessage(result.data, "Could not save the facilitator."), values: collectValues(formData) };
    return { ok: true };
  } catch (err) {
    return errorState(err, formData, "Could not save the facilitator.");
  }
}

/** Unlike the other deletes, this one is routinely refused — a facilitator
 * still assigned to a training can't go — so the Backend's reason is thrown
 * for the list page to show instead of being dropped. */
export async function deleteTrainer(id: string): Promise<void> {
  const result = await sendJson("DELETE", `/trainers/${id}`);
  if (!result.ok) throw new Error(backendMessage(result.data, "Could not delete the facilitator."));
}

// ---------------------------------------------------------------------------
// Consultancy services
// ---------------------------------------------------------------------------

export async function saveService(formData: FormData): Promise<FormState> {
  const id = str(formData, "id") || null;
  const title = str(formData, "title");
  if (!title)
    return { ok: false, errors: { title: "Title is required." }, values: collectValues(formData) };

  const body = {
    title,
    slug: str(formData, "slug") || slugify(title),
    summary: str(formData, "summary"),
    description: str(formData, "description"),
    image: str(formData, "image") || "/Images/Trainingimgae/consultancy.jpg",
    icon: str(formData, "icon") || "compass",
    engagement: str(formData, "engagement") || "Project-based",
    deliverables: linesToArray(str(formData, "deliverables")),
    idealFor: linesToArray(str(formData, "idealFor")),
    published: bool(formData, "published"),
    sortOrder: num(formData, "sortOrder"),
  };

  try {
    const result = id
      ? await sendJson("PATCH", `/consultancy-services/${id}`, body)
      : await sendJson("POST", "/consultancy-services", body);
    if (!result.ok)
      return { ok: false, message: backendMessage(result.data, "Could not save the service."), values: collectValues(formData) };
    return { ok: true };
  } catch (err) {
    return errorState(err, formData, "Could not save the service.");
  }
}

export async function deleteService(id: string): Promise<void> {
  await sendJson("DELETE", `/consultancy-services/${id}`);
}

// ---------------------------------------------------------------------------
// Job postings
// ---------------------------------------------------------------------------

export async function saveJob(formData: FormData): Promise<FormState> {
  const id = str(formData, "id") || null;
  const title = str(formData, "title");
  if (!title)
    return { ok: false, errors: { title: "Title is required." }, values: collectValues(formData) };

  const closesRaw = str(formData, "closesAt");
  const closesAt = closesRaw ? new Date(closesRaw) : null;
  if (closesAt && Number.isNaN(closesAt.getTime()))
    return { ok: false, errors: { closesAt: "Enter a valid closing date." }, values: collectValues(formData) };

  const salaryMin = str(formData, "salaryMin") ? num(formData, "salaryMin") : null;
  const salaryMax = str(formData, "salaryMax") ? num(formData, "salaryMax") : null;
  if (salaryMin != null && salaryMax != null && salaryMax < salaryMin)
    return { ok: false, errors: { salaryMax: "The maximum must be at least the minimum." }, values: collectValues(formData) };

  const body = {
    title,
    slug: str(formData, "slug") || slugify(title),
    department: str(formData, "department") || "General",
    location: str(formData, "location") || "Singapore",
    employment: str(formData, "employment") || "Full-time",
    workMode: str(formData, "workMode") || "On-site",
    experience: str(formData, "experience") || "2-4 years",
    salaryMin,
    salaryMax,
    summary: str(formData, "summary"),
    description: str(formData, "description"),
    requirements: linesToArray(str(formData, "requirements")),
    benefits: linesToArray(str(formData, "benefits")),
    published: bool(formData, "published"),
    closesAt: closesAt ? closesAt.toISOString() : null,
  };

  try {
    const result = id
      ? await sendJson("PATCH", `/careers/jobs/${id}`, body)
      : await sendJson("POST", "/careers/jobs", body);
    if (!result.ok)
      return { ok: false, message: backendMessage(result.data, "Could not save the role."), values: collectValues(formData) };
    return { ok: true };
  } catch (err) {
    return errorState(err, formData, "Could not save the role.");
  }
}

export async function deleteJob(id: string): Promise<void> {
  await sendJson("DELETE", `/careers/jobs/${id}`);
}

// ---------------------------------------------------------------------------
// Blog posts
// ---------------------------------------------------------------------------

export async function savePost(formData: FormData): Promise<FormState> {
  const id = str(formData, "id") || null;
  const title = str(formData, "title");
  if (!title)
    return { ok: false, errors: { title: "Title is required." }, values: collectValues(formData) };

  const content = str(formData, "content");
  if (!content && !id)
    return { ok: false, errors: { content: "An article needs a body." }, values: collectValues(formData) };

  const publishedAtRaw = str(formData, "publishedAt");
  let publishedAt: string | null = null;
  if (publishedAtRaw) {
    const parsed = new Date(publishedAtRaw);
    if (Number.isNaN(parsed.getTime()))
      return { ok: false, errors: { publishedAt: "Enter a valid date." }, values: collectValues(formData) };
    publishedAt = parsed.toISOString();
  }

  const body = {
    title,
    slug: str(formData, "slug") || slugify(title),
    excerpt: str(formData, "excerpt"),
    content,
    // Already-uploaded URL by the time this submits — the cover image field
    // uploads immediately on crop-confirm, not deferred to save (see
    // PostForm.tsx). Falls back to the stock placeholder only for a post
    // that never got a cover at all.
    coverImage: str(formData, "coverImage") || "/Images/Trainingimgae/traing.jpg",
    category: str(formData, "category") || "Insights",
    tags: linesToArray(str(formData, "tags")),
    published: bool(formData, "published"),
    featured: bool(formData, "featured"),
    listedOnBlog: bool(formData, "listedOnBlog"),
    membersOnly: bool(formData, "membersOnly"),
    publishedAt,
    writtenByName: str(formData, "writtenByName"),
    writtenByPosition: str(formData, "writtenByPosition"),
    // authorId deliberately omitted — the Author picker was removed in
    // favour of the freeform Written-by fields above; omitting the key
    // (rather than sending null) keeps whatever an old post already had.
  };

  try {
    const result = id
      ? await sendJson("PATCH", `/blog/${id}`, body)
      : await sendJson("POST", "/blog", body);
    if (!result.ok)
      return { ok: false, message: backendMessage(result.data, "Could not save the post."), values: collectValues(formData) };
    return { ok: true };
  } catch (err) {
    return errorState(err, formData, "Could not save the post.");
  }
}

export async function deletePost(id: string): Promise<void> {
  await sendJson("DELETE", `/blog/${id}`);
}

// ---------------------------------------------------------------------------
// Newsletter
// ---------------------------------------------------------------------------

export async function saveNewsletter(formData: FormData): Promise<FormState> {
  const id = str(formData, "id") || null;
  const title = str(formData, "title");
  if (!title)
    return { ok: false, errors: { title: "Title is required." }, values: collectValues(formData) };

  // An issue holds any number of stories, submitted as indexed fields
  // (story0Image, story1Image, ...) — the same repeater convention
  // eventsActions uses for gallery/sponsor slots.
  const storyCount = num(formData, "storyCount", 0);
  const items = Array.from({ length: storyCount }, (_, i) => ({
    heading: str(formData, `story${i}Heading`),
    image: str(formData, `story${i}Image`),
    message: str(formData, `story${i}Message`),
    referenceLink: str(formData, `story${i}ReferenceLink`),
  }));

  if (items.length === 0)
    return {
      ok: false,
      errors: { items: "Add at least one story." },
      values: collectValues(formData),
    };

  // Report the first incomplete story by its position — a bare "an image is
  // required" is useless once there are five of them on the page. The
  // reference link is deliberately not checked: a story that points nowhere
  // is valid and simply renders without the "Read full article" button.
  for (const [i, item] of items.entries()) {
    const missing = !item.image ? "an image" : !item.message ? "a message" : null;
    if (missing) {
      return {
        ok: false,
        errors: { items: `Story ${i + 1} still needs ${missing}.` },
        values: collectValues(formData),
      };
    }
  }

  const body = {
    title,
    slug: str(formData, "slug") || slugify(title),
    items,
    published: bool(formData, "published"),
    membersOnly: bool(formData, "membersOnly"),
    featured: bool(formData, "featured"),
  };

  try {
    const result = id
      ? await sendJson("PATCH", `/newsletter/${id}`, body)
      : await sendJson("POST", "/newsletter", body);
    if (!result.ok)
      return {
        ok: false,
        message: backendMessage(result.data, "Could not save the newsletter."),
        values: collectValues(formData),
      };
    return { ok: true };
  } catch (err) {
    return errorState(err, formData, "Could not save the newsletter.");
  }
}

export async function deleteNewsletter(id: string): Promise<void> {
  await sendJson("DELETE", `/newsletter/${id}`);
}

/** Same shape as uploadContentImage, own storage dir (`uploads/newsletters`)
 * — the Backend keeps each domain's uploads separate. */
export async function uploadNewsletterImage(file: File): Promise<{ url: string }> {
  const token = sessionStorage.getItem("token");
  if (!token) throw new Error("Not authorised.");
  const body = new FormData();
  body.append("file", file);
  const response = await fetch(`${__API_URL__}/uploads/newsletters`, {
    method: "POST",
    headers: { Authorization: `Bearer ${token}` },
    body,
  });
  const data = await response.json().catch(() => ({}));
  if (!response.ok) throw new Error(backendMessage(data, "Could not upload the image."));
  return data as { url: string };
}

/** Uploads a (cropped) image to Backend/uploads/content/ and returns its
 * path. Called immediately on crop-confirm — for the cover image and for
 * images inserted inline in the article body — not deferred to form
 * submit, since an inline image's URL needs to be embedded into the
 * content right away. Deliberately not built on sendJson: a multipart body
 * must NOT get sendJson's JSON Content-Type, fetch needs to compute the
 * multipart boundary itself. */
export async function uploadContentImage(file: File): Promise<{ url: string }> {
  const token = sessionStorage.getItem("token");
  if (!token) throw new Error("Not authorised.");
  const body = new FormData();
  body.append("file", file);
  const response = await fetch(`${__API_URL__}/uploads/content`, {
    method: "POST",
    headers: { Authorization: `Bearer ${token}` },
    body,
  });
  const data = await response.json().catch(() => ({}));
  if (!response.ok) throw new Error(backendMessage(data, "Could not upload the image."));
  return data as { url: string };
}

/** Lesson media for the course-content builder — a video, an image or a PDF
 * handout — into its own storage dir (`uploads/course-media`), on a wider
 * allow-list than the other content routes. Uploaded the moment the file is
 * chosen, like the two above, because the item draft has to hold the returned
 * path before anything is saved. Deliberately not built on sendJson: a
 * multipart body must NOT get sendJson's JSON Content-Type, fetch needs to
 * compute the multipart boundary itself. */
export async function uploadCourseMedia(file: File): Promise<{ url: string }> {
  const token = sessionStorage.getItem("token");
  if (!token) throw new Error("Not authorised.");
  const body = new FormData();
  body.append("file", file);
  const response = await fetch(`${__API_URL__}/uploads/course-media`, {
    method: "POST",
    headers: { Authorization: `Bearer ${token}` },
    body,
  });
  const data = await response.json().catch(() => ({}));
  if (!response.ok) throw new Error(backendMessage(data, "Could not upload the file."));
  return data as { url: string };
}

/** "Generate with AI" — draft-only, nothing is saved until the admin hits
 * Publish/Save on the (now pre-filled) form. */
export async function generateBlogContent(
  topic: string,
): Promise<{ title: string; excerpt: string; contentHtml: string }> {
  const result = await sendJson("POST", "/blog/generate", { topic });
  if (!result.ok) throw new Error(backendMessage(result.data, "Could not generate the blog."));
  return result.data as { title: string; excerpt: string; contentHtml: string };
}

export type FeedbackEntry = {
  _id: string;
  rating: number;
  message: string;
  email: string;
  name: string;
  featured: boolean;
  createdAt: string;
};

/** Admin: full feedback detail (email included) for the Blog editor's
 * feedback panel — only shown once a post has an id (i.e. editing, not
 * creating). */
export async function fetchPostFeedback(postId: string): Promise<FeedbackEntry[]> {
  const result = await sendJson("GET", `/blog/id/${postId}/feedback`);
  if (!result.ok) throw new Error(backendMessage(result.data, "Could not load feedback."));
  return result.data as FeedbackEntry[];
}

/** Admin: approve/unapprove one entry for public display. */
export async function setFeedbackFeatured(
  postId: string,
  feedbackId: string,
  featured: boolean,
): Promise<FeedbackEntry> {
  const result = await sendJson("PATCH", `/blog/id/${postId}/feedback/${feedbackId}`, { featured });
  if (!result.ok) throw new Error(backendMessage(result.data, "Could not update feedback."));
  return result.data as FeedbackEntry;
}

// ---------------------------------------------------------------------------
// Submission status updates
// ---------------------------------------------------------------------------

export async function updateRegistrationStatus(id: string, status: string): Promise<void> {
  await sendJson("PATCH", `/registrations/${id}/status`, { status });
}

/**
 * The transfer arrived. The only call in the app that can turn a registrant's
 * claim into money — "I have paid" is an assertion nothing has checked, and
 * PayNow gives no callback to check it with, so somebody reading the bank
 * statement is the whole verification. It also confirms the place, which is
 * what the enrolment flow means end to end; the Backend keeps a cancelled
 * booking cancelled, so recording a payment never quietly reinstates a place
 * an admin dropped.
 *
 * Unlike the status updaters above this throws when the Backend refuses.
 * Swallowing a failed money write would leave the list showing an unconfirmed
 * row with nothing to explain why.
 */
export async function verifyRegistrationPayment(id: string): Promise<void> {
  const result = await sendJson("PATCH", `/registrations/${id}/verify-payment`);
  if (!result.ok) throw new Error(backendMessage(result.data, "Could not confirm the payment."));
}

/** What the resend answers with: whether a mail server took the message, plus
 * the row's own two dates so the list can re-render the outcome without
 * waiting on a refetch. */
export type ConfirmationEmailResult = {
  sent: boolean;
  confirmationEmailAttemptedAt: string | null;
  confirmationEmailSentAt: string | null;
};

/**
 * Send a confirmed booking's joining details again — the Classroom link or the
 * venue address, whichever its format calls for.
 *
 * Throws when the Backend refuses, like verifyRegistrationPayment above: only
 * a confirmed booking has a confirmation to send. A `sent: false` is not a
 * refusal though — the request succeeded and no mail server took the message,
 * which is the ordinary answer wherever SMTP is unconfigured. Callers must
 * show that as the failure it is; a silent success here is the one thing the
 * two dates exist to prevent.
 */
export async function resendRegistrationConfirmation(
  id: string,
): Promise<ConfirmationEmailResult> {
  const result = await sendJson("POST", `/registrations/${id}/resend-confirmation`);
  if (!result.ok) throw new Error(backendMessage(result.data, "Could not send the confirmation."));
  return result.data as ConfirmationEmailResult;
}

export async function updateEnquiryStatus(id: string, status: string): Promise<void> {
  await sendJson("PATCH", `/consultancy-enquiries/${id}/status`, { status });
}

export async function updateApplicationStatus(id: string, status: string): Promise<void> {
  await sendJson("PATCH", `/careers/applications/${id}/status`, { status });
}

export async function toggleMessageHandled(id: string): Promise<void> {
  await sendJson("PATCH", `/contact-messages/${id}/toggle-handled`);
}

// ---------------------------------------------------------------------------
// Landing sections
// ---------------------------------------------------------------------------

/** An untouched `<input type="file">` still submits an entry — an empty File
 * with no name and zero size — so "was anything actually chosen" has to be
 * checked explicitly, not just truthiness of the FormData entry. */
async function uploadIfPresent(formData: FormData, fieldName: string): Promise<string | null> {
  const file = formData.get(fieldName);
  if (!(file instanceof File) || file.size === 0) return null;
  const { url } = await uploadLandingMedia(file);
  return url;
}

function readVariant(formData: FormData): LandingVariant {
  const value = str(formData, "variant");
  return (LANDING_VARIANTS as readonly string[]).includes(value)
    ? (value as LandingVariant)
    : "modern";
}

function landingErrorState(err: unknown, formData: FormData): FormState {
  if (err instanceof LandingServiceError) {
    return {
      ok: false,
      message: err.fieldErrors?.length ? err.fieldErrors.join(" ") : err.message,
      values: collectValues(formData),
    };
  }
  if (err instanceof Error) {
    return { ok: false, message: err.message, values: collectValues(formData) };
  }
  return { ok: false, message: "Something went wrong.", values: collectValues(formData) };
}

/** The slideshow editor posts its list as one JSON string field. */
function parseSlides(raw: string): { src: string; caption: string }[] {
  try {
    const parsed = JSON.parse(raw || "[]") as unknown;
    if (!Array.isArray(parsed)) return [];
    return parsed
      .filter((x): x is { src: string; caption?: string } => !!x && typeof (x as { src?: unknown }).src === "string")
      .slice(0, 12)
      .map((x) => ({ src: x.src, caption: String(x.caption ?? "").slice(0, 160) }));
  } catch {
    return [];
  }
}

export async function saveHeroSection(formData: FormData): Promise<FormState> {
  const content = {
    eyebrow: str(formData, "eyebrow"),
    title: str(formData, "title"),
    titleAccent: str(formData, "titleAccent"),
    description: str(formData, "description"),
    primaryCtaLabel: str(formData, "primaryCtaLabel"),
    primaryCtaHref: str(formData, "primaryCtaHref"),
    secondaryCtaLabel: str(formData, "secondaryCtaLabel"),
    secondaryCtaHref: str(formData, "secondaryCtaHref"),
    videoSrc: str(formData, "videoSrc"),
    posterSrc: str(formData, "posterSrc"),
    slides: parseSlides(str(formData, "slides")),
  };
  try {
    const [uploadedVideo, uploadedPoster] = await Promise.all([
      uploadIfPresent(formData, "videoFile"),
      uploadIfPresent(formData, "posterFile"),
    ]);
    if (uploadedVideo) content.videoSrc = uploadedVideo;
    if (uploadedPoster) content.posterSrc = uploadedPoster;

    await patchLandingSectionContent("hero", content);
    await patchLandingSectionVariant("hero", readVariant(formData));
    return { ok: true };
  } catch (err) {
    return landingErrorState(err, formData);
  }
}

function parsePairLines(text: string): { value: string; label: string }[] {
  return text
    .split("\n")
    .map((line) => {
      const [value, label] = line.split("|");
      return { value: (value ?? "").trim(), label: (label ?? "").trim() };
    })
    .filter((item) => item.value && item.label);
}

export async function saveStatsSection(formData: FormData): Promise<FormState> {
  const items = parsePairLines(str(formData, "items"));
  if (items.length === 0) {
    return {
      ok: false,
      errors: { items: "Add at least one stat, one per line as “value | label”." },
      values: collectValues(formData),
    };
  }
  try {
    await patchLandingSectionContent("stats", { items });
    await patchLandingSectionVariant("stats", readVariant(formData));
    return { ok: true };
  } catch (err) {
    return landingErrorState(err, formData);
  }
}

export async function savePillarsSection(formData: FormData): Promise<FormState> {
  // Fixed 4 — positionally matched to Trainings/Events/Consultancy/Careers
  // (their icon and link stay hardcoded in the renderer; only copy is here).
  const items = [0, 1, 2, 3].map((i) => ({
    title: str(formData, `pillar${i}Title`),
    description: str(formData, `pillar${i}Description`),
  }));
  try {
    await patchLandingSectionContent("pillars", { items });
    await patchLandingSectionVariant("pillars", readVariant(formData));
    return { ok: true };
  } catch (err) {
    return landingErrorState(err, formData);
  }
}

export async function saveConsultancySection(formData: FormData): Promise<FormState> {
  const content = {
    eyebrow: str(formData, "eyebrow"),
    title: str(formData, "title"),
    description: str(formData, "description"),
    image: str(formData, "image"),
    ctaLabel: str(formData, "ctaLabel"),
    ctaHref: str(formData, "ctaHref"),
  };
  try {
    const uploadedImage = await uploadIfPresent(formData, "imageFile");
    if (uploadedImage) content.image = uploadedImage;

    await patchLandingSectionContent("consultancy", content);
    await patchLandingSectionVariant("consultancy", readVariant(formData));
    return { ok: true };
  } catch (err) {
    return landingErrorState(err, formData);
  }
}

export async function saveCtaSection(formData: FormData): Promise<FormState> {
  const content = {
    title: str(formData, "title"),
    description: str(formData, "description"),
    primaryCtaLabel: str(formData, "primaryCtaLabel"),
    primaryCtaHref: str(formData, "primaryCtaHref"),
    secondaryCtaLabel: str(formData, "secondaryCtaLabel"),
    secondaryCtaHref: str(formData, "secondaryCtaHref"),
  };
  try {
    await patchLandingSectionContent("cta", content);
    await patchLandingSectionVariant("cta", readVariant(formData));
    return { ok: true };
  } catch (err) {
    return landingErrorState(err, formData);
  }
}

/** Shared by the four DB-driven sections — only the surrounding copy and
 * item count live here, never the items themselves. */
async function saveListSection(key: LandingSectionKey, formData: FormData): Promise<FormState> {
  const content = {
    eyebrow: str(formData, "eyebrow"),
    title: str(formData, "title"),
    description: str(formData, "description"),
    ctaLabel: str(formData, "ctaLabel"),
    ctaHref: str(formData, "ctaHref"),
    take: num(formData, "take", 3),
  };
  try {
    await patchLandingSectionContent(key, content);
    await patchLandingSectionVariant(key, readVariant(formData));
    return { ok: true };
  } catch (err) {
    return landingErrorState(err, formData);
  }
}

export async function saveTrainingsListSection(formData: FormData) {
  return saveListSection("trainings", formData);
}

export async function saveEventsListSection(formData: FormData) {
  return saveListSection("events", formData);
}

export async function saveCareersListSection(formData: FormData) {
  return saveListSection("careers", formData);
}

export async function saveBlogListSection(formData: FormData) {
  return saveListSection("blog", formData);
}

/** The list page submits the value it wants, not the current one — no
 * fetch-then-flip round trip needed. */
export async function setLandingSectionVisibility(formData: FormData): Promise<void> {
  const key = str(formData, "key") as LandingSectionKey;
  const visible = str(formData, "visible") === "true";
  await patchLandingSectionVisibility(key, visible);
}

export async function moveLandingSection(formData: FormData): Promise<void> {
  const key = str(formData, "key") as LandingSectionKey;
  const direction = str(formData, "direction") === "up" ? "up" : "down";
  await patchLandingSectionMove(key, direction);
}

// ---------------------------------------------------------------------------
// Memberships
// ---------------------------------------------------------------------------

/**
 * Plans. `perks` is a checkbox list, so it comes through `list()` rather than
 * `str()` — FormData.get would see only the last ticked box.
 *
 * A membership deliberately does not change what a course costs — the
 * percentage discount that used to live on a plan was removed, so there is no
 * money field here at all beyond the plan's own price.
 */
export async function saveMembershipPlan(formData: FormData): Promise<FormState> {
  const id = str(formData, "id") || null;
  const name = str(formData, "name");
  if (!name)
    return { ok: false, errors: { name: "Name is required." }, values: collectValues(formData) };

  const body = {
    name,
    description: str(formData, "description"),
    // The form asks for a price in dollars because that is what the admin
    // knows; the Backend stores and charges in minor units, and this is the
    // one line that converts. Rounded because a price carrying a fraction of
    // a cent is not one a PayNow QR can express.
    priceCents: Math.round(num(formData, "price") * 100),
    currency: str(formData, "currency") || "SGD",
    durationDays: num(formData, "durationDays", 365),
    perks: list(formData, "perks"),
    published: bool(formData, "published"),
    // only sent when the field was on the form (the OBIES link configured), so saving never clears it by accident
    ...(formData.has("obiesPlanId") ? { obiesPlanId: str(formData, "obiesPlanId") } : {}),
  };

  try {
    const result = id
      ? await sendJson("PATCH", `/memberships/admin/plans/${id}`, body)
      : await sendJson("POST", "/memberships/admin/plans", body);
    if (!result.ok)
      return {
        ok: false,
        message: backendMessage(result.data, "Could not save the plan."),
        values: collectValues(formData),
      };
    return { ok: true };
  } catch (err) {
    return errorState(err, formData, "Could not save the plan.");
  }
}

/** Archive rather than delete — memberships sold on a plan keep pointing at
 * it, and an admin reading last year's sales should still be able to open it.
 * The list page sends the value it wants, so there is no read-then-flip. */
export async function setMembershipPlanArchived(id: string, archived: boolean): Promise<void> {
  const result = await sendJson("PATCH", `/memberships/admin/plans/${id}/archive`, { archived });
  // sendJson resolves for a 4xx as readily as a 200 — it throws only when the
  // request never reached the server. Without this the caller's try/catch can
  // never fire on a refusal, and the page reports success for a write the API
  // rejected. Same shape as verifyRegistrationPayment, which is the convention.
  if (!result.ok) throw new Error(backendMessage(result.data, "Could not update the plan."));
}

/** The money arrived. This is also what starts the membership — the Backend
 * stamps the term, applies the perks and sends the welcome email off the back
 * of it, which is why there is no separate "activate" button to get wrong. */
export async function verifyMembershipPayment(id: string): Promise<void> {
  const result = await sendJson("PATCH", `/memberships/${id}/verify-payment`);
  // This one matters most of the three: it is the money write, and the list
  // was announcing "<name>'s membership is active" off a call the API had
  // refused — a conflict, an already-verified row, a validation failure, all
  // reported as success.
  if (!result.ok) throw new Error(backendMessage(result.data, "Could not confirm the payment."));
}

/** Send the welcome email again. Returns whether it actually went, because
 * sendBestEffort swallows failures — without the flag the admin would be
 * told "sent" by a click that reached a dead SMTP host. */
export async function resendMembershipWelcome(id: string): Promise<{ sent: boolean }> {
  const result = await sendJson("POST", `/memberships/${id}/resend-welcome`);
  if (!result.ok) throw new Error(backendMessage(result.data, "Could not resend the welcome email."));
  return result.data as { sent: boolean };
}

/** Cancel, expire early, or put a mistakenly cancelled one back to pending.
 * "active" is deliberately not offered: see verifyMembershipPayment. */
export async function updateMembershipStatus(
  id: string,
  status: "pending" | "expired" | "cancelled",
): Promise<void> {
  const result = await sendJson("PATCH", `/memberships/${id}/status`, { status });
  if (!result.ok) throw new Error(backendMessage(result.data, "Could not change the status."));
}

export * from "@/eventsActions";
