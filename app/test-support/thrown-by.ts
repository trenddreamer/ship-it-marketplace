// For tests: what a loader, an action or a session check throws. React Router
// code refuses by throwing a Response (a redirect, a 403, a 404), not by
// returning one. Its own file, with no imports, so a module's tests can use
// it without loading the app's database.

/** The Response that `promise` throws. Fails when it settles, or throws anything else. */
export async function thrownBy(promise: Promise<unknown>): Promise<Response> {
  try {
    await promise;
  } catch (thrown) {
    if (thrown instanceof Response) return thrown;
    throw thrown;
  }
  throw new Error("expected a Response to be thrown");
}
