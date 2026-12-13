export default {
  extends: ["@commitlint/config-conventional"],
  // The subject stays short; a body may carry links and log lines.
  rules: { "body-max-line-length": [0], "footer-max-line-length": [0] },
};
