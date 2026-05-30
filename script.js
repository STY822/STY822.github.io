(function () {
  const body = document.body;
  const menuButton = document.querySelector("[data-menu-toggle]");
  const nav = document.querySelector("[data-nav]");

  if (menuButton && nav) {
    menuButton.addEventListener("click", () => {
      const isOpen = body.classList.toggle("menu-open");
      menuButton.setAttribute("aria-expanded", String(isOpen));
    });

    nav.addEventListener("click", (event) => {
      const target = event.target.closest("a");
      if (!target) return;
      body.classList.remove("menu-open");
      menuButton.setAttribute("aria-expanded", "false");
    });
  }

  document.querySelectorAll("[data-track]").forEach((element) => {
    element.addEventListener("click", () => {
      trackEvent(element.dataset.track || "click", {
        position: element.dataset.position || "unknown",
        label: element.dataset.label || element.textContent.trim().slice(0, 80)
      });
    });
  });

  prefillServiceFromUrl();
  setupAppointmentForms();
  setupReviewCarousels();
  setupBackToTop();

  function setupBackToTop() {
    const button = document.createElement("button");
    button.className = "back-to-top";
    button.type = "button";
    button.setAttribute("aria-label", "返回顶部");
    button.innerHTML = '<span aria-hidden="true"></span>';
    document.body.appendChild(button);

    const syncVisibility = () => {
      button.classList.toggle("is-visible", window.scrollY > 420);
    };

    button.addEventListener("click", () => {
      window.scrollTo({ top: 0, behavior: "smooth" });
      trackEvent("click_back_to_top", { position: "floating_button" });
    });

    window.addEventListener("scroll", syncVisibility, { passive: true });
    syncVisibility();
  }

  function setupReviewCarousels() {
    document.querySelectorAll("[data-review-carousel]").forEach((carousel) => {
      const viewport = carousel.querySelector(".review-viewport");
      const track = carousel.querySelector("[data-review-track]");
      const pages = Array.from(carousel.querySelectorAll(".review-page"));
      let activeIndex = 0;

      if (!viewport || !track || pages.length <= 1) return;

      track.style.width = `${pages.length * 100}%`;
      pages.forEach((page) => {
        page.style.flexBasis = `${100 / pages.length}%`;
      });

      const showPage = (nextIndex) => {
        activeIndex = (nextIndex + pages.length) % pages.length;
        track.style.transform = `translateX(-${activeIndex * viewport.clientWidth}px)`;
        pages.forEach((page, index) => {
          page.setAttribute("aria-hidden", String(index !== activeIndex));
        });
      };

      carousel.addEventListener("click", (event) => {
        const previousButton = event.target.closest("[data-review-prev]");
        const nextButton = event.target.closest("[data-review-next]");
        if (!previousButton && !nextButton) return;

        if (previousButton) {
          showPage(activeIndex - 1);
          trackEvent("click_review_carousel_prev", { position: "home_review" });
        }
        if (nextButton) {
          showPage(activeIndex + 1);
          trackEvent("click_review_carousel_next", { position: "home_review" });
        }
      });

      carousel.addEventListener("keydown", (event) => {
        if (event.key === "ArrowLeft") {
          event.preventDefault();
          showPage(activeIndex - 1);
        }
        if (event.key === "ArrowRight") {
          event.preventDefault();
          showPage(activeIndex + 1);
        }
      });

      window.addEventListener("resize", () => {
        showPage(activeIndex);
      });
      showPage(0);
    });
  }

  function setupAppointmentForms() {
    document.querySelectorAll("[data-appointment-form]").forEach((form) => {
      const status = form.querySelector("[data-form-status]");
      form.addEventListener("submit", (event) => {
        event.preventDefault();
        const data = new FormData(form);
        const name = String(data.get("name") || "").trim();
        const phone = String(data.get("phone") || "").trim();
        const service = String(data.get("service") || "").trim();
        const message = String(data.get("message") || "").trim();

        if (!name || !phone || !service || !message) {
          setStatus(status, "请填写称呼、联系电话、服务类型和说明。", "error");
          trackEvent("form_error", { position: form.dataset.position || "form" });
          return;
        }

        const whatsappMessage = [
          `你好 Sunrise Dental，我想预约牙科咨询。`,
          `称呼: ${name}`,
          `联系电话: ${phone}`,
          `服务类型: ${service}`,
          `说明: ${message}`
        ].filter(Boolean).join("\n");

        const url = `https://wa.me/60149109108?text=${encodeURIComponent(whatsappMessage)}`;
        setStatus(status, "正在打开 WhatsApp，请确认内容后发送。", "success");
        trackEvent("submit_appointment_form", { position: form.dataset.position || "form" });
        window.open(url, "_blank", "noopener,noreferrer");
      });
    });
  }

  function prefillServiceFromUrl() {
    const params = new URLSearchParams(window.location.search);
    const service = params.get("service");
    if (!service) return;
    const normalized = {
      "check-up": "牙齿检查",
      "filling": "补牙",
      "root-canal": "根管治疗",
      "wisdom-tooth": "智慧牙处理",
      "implant-consultation": "种植牙",
      "dental-implant": "种植牙",
      "orthodontics": "牙齿矫正",
      "restorative-treatment": "修复治疗",
      "periodontal-treatment": "牙周治疗",
      "preventive-treatment": "预防性护理",
      "endodontic-treatment": "牙髓治疗",
      "removable-prosthetics": "活动义齿",
      "fixed-prosthetics": "固定修复",
      "oral-surgery": "口腔外科",
      "teeth-whitening": "牙齿美白"
    }[service];
    if (!normalized) return;
    document.querySelectorAll('select[name="service"]').forEach((select) => {
      select.value = normalized;
    });
  }

  function setStatus(element, message, type) {
    if (!element) return;
    element.textContent = message;
    element.classList.remove("is-error", "is-success");
    element.classList.add(type === "error" ? "is-error" : "is-success");
  }

  function trackEvent(name, params) {
    const safeParams = Object.assign({ event: name }, params || {});
    window.dataLayer = window.dataLayer || [];
    window.dataLayer.push(safeParams);
    if (window.gtag) {
      window.gtag("event", name, params || {});
    }
  }
})();
