// A resource route (no page): the layout's Feedback dialog posts here, with
// useFetcher, so giving Feedback never leaves the page. Any signed-in Account
// may give it. The answer is the feedback module's result, as data. In demo
// mode it takes no Feedback: every post gets a 403 with a plain message.
import { data } from "react-router";
import { requireAccount } from "~/accounts.server";
import { config } from "~/config.server";
import { db } from "~/db/client.server";
import { demo } from "~/demo.server";
import {
  currentCommit,
  feedbackFormSchema,
  feedbackTracker,
  giveFeedback,
} from "~/modules/feedback/server";
import { refuseFeedbackWhenOff } from "~/modules/demo";
import type { Route } from "./+types/feedback";

// A real GitHub issue only when the Feedback App is configured: never from the checks or the journey.
const tracker = feedbackTracker(config.feedback);

export async function action({ request }: Route.ActionArgs) {
  return refuseFeedbackWhenOff(demo, async () => {
    const account = await requireAccount(request, "customer", "vendor", "admin");
    const parsed = feedbackFormSchema.safeParse(Object.fromEntries(await request.formData()));
    if (!parsed.success) {
      return data({ kind: "invalid" as const, reason: "Write your Feedback in the box." }, 400);
    }
    return giveFeedback(db, tracker, { account, ...parsed.data, commit: currentCommit() });
  });
}
