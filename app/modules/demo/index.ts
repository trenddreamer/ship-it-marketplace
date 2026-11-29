// Entry point: demo mode (DEMO_MODE=true). What the demo says on every page,
// on the sign-up pages and on the sign-in page, worked out once as the app
// starts; the 403 the Feedback route answers, as the demo takes no Feedback;
// and the 503 that refuses every request while the demo's Admin still has
// the default password. The seed's demo Accounts themselves are in
// `./accounts`.
export {
  demoRefusal,
  refuseFeedbackWhenOff,
  refuseUntilSetUp,
  startDemo,
  type Demo,
  type DemoAccount,
} from "./lib/demo";
