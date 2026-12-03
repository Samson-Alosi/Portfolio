document.addEventListener("DOMContentLoaded", function () {
  const logoIntro = document.getElementById("logo-intro");
  const logoIntroVideo = document.getElementById("logo-intro-video");
  const logoIntroSkip = document.getElementById("logo-intro-skip");

  if (logoIntro && logoIntroVideo && logoIntroSkip) {
    const closeLogoIntro = function () {
      if (logoIntro.hidden || logoIntro.classList.contains("is-closing")) {
        return;
      }

      window.clearTimeout(logoIntroTimeout);
      logoIntro.classList.add("is-closing");
      logoIntroVideo.pause();
      window.setTimeout(function () {
        logoIntro.hidden = true;
        logoIntro.setAttribute("aria-hidden", "true");
        logoIntro.classList.remove("is-closing");
        document.querySelector(".navbar-brand")?.focus({ preventScroll: true });
      }, 350);
    };

    const logoIntroTimeout = window.setTimeout(closeLogoIntro, 6000);

    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      window.clearTimeout(logoIntroTimeout);
      logoIntro.hidden = true;
      logoIntro.setAttribute("aria-hidden", "true");
    } else {
      logoIntro.hidden = false;
      logoIntro.removeAttribute("aria-hidden");
      logoIntroSkip.focus({ preventScroll: true });
      logoIntroSkip.addEventListener("click", closeLogoIntro, { once: true });
      logoIntroVideo.addEventListener("ended", closeLogoIntro, { once: true });
      logoIntroVideo.addEventListener("error", function () {
        console.warn("The homepage logo intro video could not be loaded.");
        closeLogoIntro();
      }, { once: true });

      const playback = logoIntroVideo.play();
      if (playback) {
        playback.catch(function (error) {
          if (logoIntro.classList.contains("is-closing") || error.name === "AbortError") {
            return;
          }

          console.warn("The homepage logo intro video could not autoplay:", error);
          closeLogoIntro();
        });
      }
    }
  }

  const year = document.getElementById("year");
  if (year) {
    year.textContent = new Date().getFullYear();
  }

  const navToggle = document.querySelector(".navbar-toggler");
  const navMenu = document.getElementById("mainNav");

  if (navToggle && navMenu) {
    navToggle.addEventListener("click", function () {
      const isExpanded = navToggle.getAttribute("aria-expanded") === "true";
      navToggle.setAttribute("aria-expanded", String(!isExpanded));
      navMenu.classList.toggle("show");
    });
  }

  if (document.querySelector(".whatsapp-float")) {
    const backToTop = document.createElement("button");
    backToTop.className = "back-to-top";
    backToTop.type = "button";
    backToTop.setAttribute("aria-label", "Back to top");
    backToTop.innerHTML = '<i class="fa-solid fa-arrow-up" aria-hidden="true"></i>';
    backToTop.hidden = true;
    document.body.appendChild(backToTop);

    const updateBackToTopVisibility = function () {
      backToTop.hidden = window.scrollY < window.innerHeight;
    };

    window.addEventListener("scroll", updateBackToTopVisibility, { passive: true });
    updateBackToTopVisibility();

    backToTop.addEventListener("click", function () {
      window.scrollTo({
        top: 0,
        behavior: window.matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth"
      });
    });
  }

  const contactForm = document.querySelector(".contact-form");
  if (contactForm) {
    const saveInquiryToSupabase = async function (payload) {
      const config = window.SUPABASE_CONFIG || {};
      const hasSupabase = config.url && config.publishableKey;

      if (!hasSupabase) {
        return false;
      }

      const response = await fetch(`${config.url}/rest/v1/inquiries`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          apikey: config.publishableKey
        },
        body: JSON.stringify({
          ...payload,
          created_at: new Date().toISOString()
        })
      });

      if (!response.ok) {
        const errorText = await response.text();
        throw new Error(errorText || "Unable to save inquiry.");
      }

      return true;
    };

    contactForm.reset();

    window.addEventListener("pageshow", function () {
      contactForm.reset();
    });

    contactForm.addEventListener("submit", async function (event) {
      event.preventDefault();

      const button = contactForm.querySelector("button[type='submit']");
      const originalText = button.textContent;
      const formData = new FormData(contactForm);
      const payload = {
        first_name: formData.get("firstName") || "",
        last_name: formData.get("lastName") || "",
        email: formData.get("email") || "",
        interest: formData.get("interest") || "",
        message: formData.get("message") || "",
        source: "website"
      };

      button.textContent = "Sending...";
      button.disabled = true;

      try {
        const savedToSupabase = await saveInquiryToSupabase(payload);

        if (savedToSupabase) {
          button.textContent = "Inquiry saved";
        } else {
          contactForm.submit();
          return;
        }
      } catch (error) {
        console.error("Supabase save failed:", error);
        contactForm.submit();
        return;
      }

      setTimeout(function () {
        button.textContent = originalText;
        button.disabled = false;
        contactForm.reset();
      }, 2000);
    });
  }
});
