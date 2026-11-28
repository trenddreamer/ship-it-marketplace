// Entry point: demo mode (DEMO_MODE=true). What the demo says on every page,
// on the sign-up pages and on the sign-in page, and the check that refuses a
// demo whose Admin still has the default password. The seed's demo Accounts
// themselves are in `./accounts`.
export {
  demoBanner,
  demoNotSetUpMessage,
  demoSetupProblem,
  demoSignInAccounts,
  signUpsOffMessage,
  type DemoAccount,
} from "./lib/demo";
