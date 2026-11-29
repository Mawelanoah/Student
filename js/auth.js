/**
 * Auth helpers – register, login, logout
 * Requires: @supabase/supabase-js + js/supabase-client.js
 * Email confirmation stays ON. Redirect after verify: login.html
 */
(function () {
  var SITE_ORIGIN = "https://mawelanoah.github.io/Student";
  var LOGIN_URL = SITE_ORIGIN + "/login.html";
  var HOME_URL = SITE_ORIGIN + "/index.html";

  function showMsg(el, text, isError) {
    if (!el) return;
    el.textContent = text;
    el.style.display = "block";
    el.style.background = isError ? "#FEF2F2" : "#ECFDF5";
    el.style.color = isError ? "#DC2626" : "#059669";
    el.style.border = "1px solid " + (isError ? "#FECACA" : "#A7F3D0");
    el.style.padding = "0.75rem 1rem";
    el.style.borderRadius = "8px";
    el.style.marginBottom = "1rem";
    el.style.fontSize = "0.875rem";
    el.style.lineHeight = "1.45";
  }

  function friendlyAuthError(err) {
    if (!err) return "Something went wrong. Try again.";
    var m = (err.message || err.msg || String(err)).toLowerCase();
    var code = err.error_code || err.code || "";
    if (m.indexOf("email not confirmed") !== -1 || code === "email_not_confirmed") {
      return "Please verify your email first. Open the Student Marketplace message in your inbox and tap Verify My Email, then log in.";
    }
    if (m.indexOf("user already registered") !== -1 || m.indexOf("already been registered") !== -1) {
      return "This email is already registered. Try logging in instead.";
    }
    if (m.indexOf("invalid login") !== -1 || m.indexOf("invalid credentials") !== -1) {
      return "Wrong email or password.";
    }
    if (m.indexOf("password") !== -1 && m.indexOf("6") !== -1) {
      return "Password must be at least 6 characters.";
    }
    if (m.indexOf("email address") !== -1 && m.indexOf("invalid") !== -1) {
      return "Use a real email address (e.g. Gmail).";
    }
    if (m.indexOf("rate") !== -1 || m.indexOf("too many") !== -1) {
      return "Too many attempts. Wait a few minutes and try once.";
    }
    return err.message || err.msg || "Request failed. Check your connection and try again.";
  }

  window.smFriendlyAuthError = friendlyAuthError;

  window.smRegister = async function (form) {
    var msg = document.getElementById("auth-message");
    var client = window.getSmClient && window.getSmClient();
    if (!client) {
      showMsg(msg, "Supabase is not connected. Check js/supabase-client.js.", true);
      return;
    }
    var fullName = (form.full_name && form.full_name.value) || "";
    var email = form.email.value.trim();
    var password = form.password.value;
    if (!email || !password) {
      showMsg(msg, "Email and password are required.", true);
      return;
    }
    if (password.length < 6) {
      showMsg(msg, "Password must be at least 6 characters.", true);
      return;
    }
    var btn = form.querySelector('[type="submit"]');
    if (btn) {
      btn.disabled = true;
      btn.textContent = "Creating account…";
    }
    try {
      var result = await client.auth.signUp({
        email: email,
        password: password,
        options: {
          data: { full_name: fullName },
          emailRedirectTo: LOGIN_URL
        }
      });
      if (result.error) throw result.error;

      var session = result.data && result.data.session;
      var user = result.data && result.data.user;

      if (user && !session) {
        showMsg(
          msg,
          "Account created. Check your email for a message from Student Marketplace and tap Verify My Email. After that, return here to log in.",
          false
        );
        return;
      }

      showMsg(msg, "Account created. You are logged in — redirecting…", false);
      form.reset();
      setTimeout(function () {
        window.location.href = "index.html";
      }, 1200);
    } catch (err) {
      showMsg(msg, friendlyAuthError(err), true);
    } finally {
      if (btn) {
        btn.disabled = false;
        btn.textContent = "Create account";
      }
    }
  };

  window.smLogin = async function (form) {
    var msg = document.getElementById("auth-message");
    var client = window.getSmClient && window.getSmClient();
    if (!client) {
      showMsg(msg, "Supabase is not connected.", true);
      return;
    }
    var email = form.email.value.trim();
    var password = form.password.value;
    var btn = form.querySelector('[type="submit"]');
    if (btn) {
      btn.disabled = true;
      btn.textContent = "Logging in…";
    }
    try {
      var result = await client.auth.signInWithPassword({ email: email, password: password });
      if (result.error) throw result.error;
      showMsg(msg, "Logged in. Redirecting…", false);
      var params = new URLSearchParams(window.location.search);
      var next = params.get("next") || "index.html";
      if (next.indexOf("http") === 0) next = "index.html";
      setTimeout(function () {
        window.location.href = next;
      }, 600);
    } catch (err) {
      showMsg(msg, friendlyAuthError(err), true);
    } finally {
      if (btn) {
        btn.disabled = false;
        btn.textContent = "Log in";
      }
    }
  };

  window.smLogout = async function (redirectTo) {
    var client = window.getSmClient && window.getSmClient();
    if (client) await client.auth.signOut();
    window.location.href = redirectTo || "index.html";
  };

  /**
   * After email confirmation, Supabase redirects with tokens in the URL hash.
   * Exchange them into a session and show a clear message.
   */
  window.smHandleAuthRedirect = async function () {
    var msg = document.getElementById("auth-message");
    var client = window.getSmClient && window.getSmClient();
    if (!client) return;

    var hash = window.location.hash || "";
    var search = window.location.search || "";

    // PKCE / query style: ?code=
    if (search.indexOf("code=") !== -1) {
      try {
        var ex = await client.auth.exchangeCodeForSession(window.location.href);
        if (ex.error) throw ex.error;
        showMsg(msg, "Email verified. You are signed in — welcome to Student Marketplace.", false);
        history.replaceState(null, "", window.location.pathname);
        setTimeout(function () {
          window.location.href = "index.html";
        }, 1500);
        return;
      } catch (e) {
        showMsg(msg, "Email may already be verified. Please log in with your password.", false);
        history.replaceState(null, "", window.location.pathname);
        return;
      }
    }

    // Implicit: #access_token=...&type=signup
    if (hash.indexOf("access_token") !== -1) {
      try {
        // supabase-js picks up session from URL automatically on getSession in v2
        var sess = await client.auth.getSession();
        if (sess.data && sess.data.session) {
          showMsg(msg, "Email verified successfully. You can use Student Marketplace now.", false);
          history.replaceState(null, "", window.location.pathname);
          setTimeout(function () {
            window.location.href = "index.html";
          }, 1500);
          return;
        }
      } catch (e) {}
      showMsg(msg, "Email verified. Please log in with your email and password.", false);
      history.replaceState(null, "", window.location.pathname);
      return;
    }

    if (search.indexOf("error=") !== -1 || hash.indexOf("error=") !== -1) {
      showMsg(msg, "Verification link expired or invalid. Register again or request a new confirmation email.", true);
      history.replaceState(null, "", window.location.pathname);
    }
  };
})();
