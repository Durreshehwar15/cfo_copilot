import { createToolkitAuthPlugin } from "@agent-native/toolkit/app/auth/server";

export default createToolkitAuthPlugin({
  workspaceAppPublicPaths: ["/"],
  // false: "/" is a normal app route (it redirects to the landing page, which
  // holds the login card) instead of the framework's separate sign-in document.
  rootAuth: false,
  marketing: false,
});
