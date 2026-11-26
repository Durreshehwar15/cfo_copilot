import { redirect } from "react-router";

// "/" used to hand off to the framework's separate sign-in document. The login
// card now lives on the landing page, so "/" just goes there.
export function loader() {
  return redirect("/welcome");
}
