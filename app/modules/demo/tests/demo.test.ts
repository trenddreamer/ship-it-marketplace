import { describe, expect, it, vi } from "vitest";
import { freshDatabase } from "~/db/fresh-database";
import { ensureFirstAdmin, signIn, signUpCustomer, signUpVendor } from "~/modules/accounts";
import { defaultAdmin, demoCustomer, demoVendorPassword, demoVendors } from "../accounts";
import { feedback } from "~/db/schema";
import { giveFeedback, type TrackerIssue } from "~/modules/feedback/server";
import { demoRefusal, refuseFeedbackWhenOff, refuseUntilSetUp, startDemo } from "../index";

/** A database whose Admin has a password other than the default, as a set-up demo's has. */
async function setUpDemoDatabase() {
  const database = await freshDatabase();
  await ensureFirstAdmin(database, { ...defaultAdmin, password: "a real secret" });
  return database;
}

/** A database whose Admin still has the seed's default password. */
async function defaultAdminDatabase() {
  const database = await freshDatabase();
  await ensureFirstAdmin(database, defaultAdmin);
  return database;
}

const ignore = () => {};

describe("demo mode off", () => {
  it("shows nothing and refuses nothing, whatever the Admin password", async () => {
    const log = vi.fn<(message: string) => void>();
    const demo = await startDemo(await defaultAdminDatabase(), false, log);

    expect(demo).toEqual({
      banner: null,
      signUpsOff: null,
      feedbackOff: null,
      signInAccounts: null,
      notSetUp: null,
    });
    expect(demoRefusal(demo)).toBeNull();
    expect(log).not.toHaveBeenCalled();
  });
});

describe("demo mode on", () => {
  it("marks every page as a demo of shared sample data, in three sentences", async () => {
    const demo = await startDemo(await setUpDemoDatabase(), true, ignore);

    expect(demo.banner).toBe(
      "Demo: seeded sample data. Nothing here is real, and nothing is charged or delivered. " +
        "Other visitors use it too, so things may change.",
    );
  });

  it("turns sign-ups off, sending a would-be sign-up to the demo Accounts", async () => {
    const demo = await startDemo(await setUpDemoDatabase(), true, ignore);

    expect(demo.signUpsOff).toBe(
      "Sign-ups are off in this demo. Sign in with one of the demo Accounts instead.",
    );
  });

  it("turns Feedback off", async () => {
    const demo = await startDemo(await setUpDemoDatabase(), true, ignore);

    expect(demo.feedbackOff).toBe("Feedback is off in this demo.");
  });

  it("lists the seeded Customer and only the approved Vendors, with their passwords", async () => {
    const demo = await startDemo(await setUpDemoDatabase(), true, ignore);

    expect(demo.signInAccounts).toEqual([
      { label: "Customer", email: "customer@ship-it.test", password: "customer-password" },
      { label: "Vendor", email: "karoo@ship-it.test", password: "vendor-password" },
      { label: "Vendor", email: "coffee@ship-it.test", password: "vendor-password" },
      { label: "Vendor", email: "spice@ship-it.test", password: "vendor-password" },
    ]);
  });

  it("never lists a pending or rejected Vendor, or the Admin", async () => {
    const demo = await startDemo(await setUpDemoDatabase(), true, ignore);
    const listed = JSON.stringify(demo.signInAccounts);

    expect(listed).not.toContain(demoVendors.bakery.email);
    expect(listed).not.toContain(demoVendors.honey.email);
    expect(listed).not.toContain(defaultAdmin.email);
    expect(listed).not.toContain(defaultAdmin.password);
  });

  it("lists Accounts that sign in with the password beside them", async () => {
    const database = await setUpDemoDatabase();
    await signUpCustomer(database, demoCustomer);
    await signUpVendor(database, {
      email: demoVendors.karoo.email,
      password: demoVendorPassword,
      businessName: "Karoo Free-Range Farm",
      description: "Eggs and meat.",
    });
    const { signInAccounts } = await startDemo(database, true, ignore);

    for (const listed of signInAccounts!.slice(0, 2)) {
      const result = await signIn(database, { email: listed.email, password: listed.password });
      expect(result).toMatchObject({ ok: true, account: { email: listed.email } });
    }
  });

  it("lets every request through once set up, and logs nothing", async () => {
    const log = vi.fn<(message: string) => void>();
    const demo = await startDemo(await setUpDemoDatabase(), true, log);

    expect(demoRefusal(demo)).toBeNull();
    expect(log).not.toHaveBeenCalled();
  });

  it("is set up when there is no Admin at all", async () => {
    const demo = await startDemo(await freshDatabase(), true, ignore);

    expect(demo.notSetUp).toBeNull();
  });
});

describe("a demo whose Admin still has the default password", () => {
  it("starts without throwing, and answers every request with a 503 saying it isn't set up", async () => {
    const demo = await startDemo(await defaultAdminDatabase(), true, ignore);
    const refusal = demoRefusal(demo);

    expect(refusal?.status).toBe(503);
    expect(await refusal?.text()).toBe(
      "The demo isn't set up yet: the Admin password is still the default.",
    );
  });

  it("shows no banner, sign-in list or sign-up message: it shows nothing but the 503", async () => {
    const demo = await startDemo(await defaultAdminDatabase(), true, ignore);

    expect(demo).toMatchObject({
      banner: null,
      signUpsOff: null,
      feedbackOff: null,
      signInAccounts: null,
    });
  });

  it("logs why, once, with how to fix it", async () => {
    const log = vi.fn<(message: string) => void>();
    await startDemo(await defaultAdminDatabase(), true, log);

    expect(log).toHaveBeenCalledOnce();
    expect(log).toHaveBeenCalledWith(
      'DEMO_MODE is on, but the stored Admin password is still the default ("admin-password"), ' +
        "so every page answers 503. Reset the demo database, set ADMIN_PASSWORD, and seed it again.",
    );
  });

  it("is still not set up when another password is configured after seeding", async () => {
    const database = await defaultAdminDatabase();
    // The Owner sets ADMIN_PASSWORD after the database was seeded: the Admin
    // already exists, so its stored password stays the default.
    await ensureFirstAdmin(database, { ...defaultAdmin, password: "a real secret" });
    const demo = await startDemo(database, true, ignore);

    expect(demoRefusal(demo)?.status).toBe(503);
  });
});

describe("the middleware every request passes through", () => {
  it("answers with the 503 and never reaches the page while the demo isn't set up", async () => {
    const demo = await startDemo(await defaultAdminDatabase(), true, ignore);
    const next = vi.fn<() => Promise<Response>>(async () => new Response("the page"));

    const response = await refuseUntilSetUp(demo)({}, next);

    expect(response.status).toBe(503);
    expect(await response.text()).toContain("The demo isn't set up yet");
    expect(next).not.toHaveBeenCalled();
  });

  it("lets the request through to the page once set up, and with demo mode off", async () => {
    for (const demo of [
      await startDemo(await setUpDemoDatabase(), true, ignore),
      await startDemo(await defaultAdminDatabase(), false, ignore),
    ]) {
      const page = new Response("the page");
      const response = await refuseUntilSetUp(demo)({}, async () => page);
      expect(response).toBe(page);
    }
  });
});

/** What the Feedback route does once past the guard: give this Account's Feedback. */
async function feedbackGiver() {
  const database = await freshDatabase();
  const signedUp = await signUpCustomer(database, demoCustomer);
  if (!signedUp.ok) throw new Error("the Customer didn't sign up");
  const { account } = signedUp;
  const issues: TrackerIssue[] = [];
  const tracker = {
    issues,
    async openIssue(issue: TrackerIssue) {
      issues.push(issue);
      return undefined;
    },
  };
  const feedbackRows = () => database.select().from(feedback).all();
  const give = () =>
    giveFeedback(database, tracker, {
      account,
      text: "The Subscriptions page could show the next Delivery's date.",
      page: "/subscriptions",
      commit: "abc1234",
    });
  return { feedbackRows, tracker, give };
}

describe("the Feedback route's guard", () => {
  it("refuses Feedback in demo mode with a plain 403, storing nothing and opening no issue", async () => {
    const demo = await startDemo(await setUpDemoDatabase(), true, ignore);
    const { feedbackRows, tracker, give } = await feedbackGiver();

    const response = await refuseFeedbackWhenOff(demo, give);

    expect(response).toBeInstanceOf(Response);
    const refusal = response as Response;
    expect(refusal.status).toBe(403);
    expect(refusal.headers.get("Content-Type")).toBe("text/plain; charset=utf-8");
    expect(await refusal.text()).toBe("Feedback is off in this demo.");
    expect(await feedbackRows()).toEqual([]);
    expect(tracker.issues).toEqual([]);
  });

  it("refuses before anything else runs, even the sign-in check", async () => {
    const demo = await startDemo(await setUpDemoDatabase(), true, ignore);
    const give = vi.fn<() => Promise<Response>>(async () => new Response("signed in?"));

    const response = await refuseFeedbackWhenOff(demo, give);

    expect(response).toBeInstanceOf(Response);
    expect((response as Response).status).toBe(403);
    expect(give).not.toHaveBeenCalled();
  });

  it("gives Feedback as before with demo mode off", async () => {
    const demo = await startDemo(await defaultAdminDatabase(), false, ignore);
    const { feedbackRows, tracker, give } = await feedbackGiver();

    const result = await refuseFeedbackWhenOff(demo, give);

    expect(result).toEqual({ kind: "sent" });
    expect(await feedbackRows()).toHaveLength(1);
    expect(tracker.issues).toHaveLength(1);
  });
});
