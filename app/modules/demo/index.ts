// Entry point: demo mode (DEMO_MODE=true). What the demo says on every page,
// on the sign-up pages and on the sign-in page, worked out once as the app
// starts, which refuses a demo whose Admin still has the default password.
// The seed's demo Accounts themselves are in `./accounts`.
export { startDemo, type Demo, type DemoAccount } from "./lib/demo";
