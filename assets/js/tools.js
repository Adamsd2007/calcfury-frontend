document.addEventListener("DOMContentLoaded", () => {
  const forms = document.querySelectorAll(".tool-form");

  forms.forEach((form) => {
    form.addEventListener("submit", async (e) => {
      e.preventDefault();

      const tool = form.dataset.tool;
      const output = form.parentElement.querySelector(".output");
      const inputs = new FormData(form);
      let inputText = "";

      inputs.forEach((value) => {
        inputText += `${value}\n`;
      });

      output.textContent = "Generating...";

      try {
        const res = await fetch("http://localhost:5000/api/generate", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            tool: tool,
            input: inputText.trim()
          })
        });

        const data = await res.json();

        if (!data.success) {
          output.textContent = "Something went wrong. Try again.";
          return;
        }

        output.textContent = data.result;
      } catch (err) {
        console.error(err);
        output.textContent = "Server error. Try again.";
      }
    });
  });

});

// Global copy-to-clipboard for tool outputs
document.addEventListener("click", (e) => {
  const btn = e.target;
  if (!btn.classList.contains("copy-btn")) return;
  const targetId = btn.getAttribute("data-target");
  if (!targetId) return;
  const el = document.getElementById(targetId);
  if (!el) return;
  const text = el.value || el.innerText || el.textContent || "";
  navigator.clipboard.writeText(text).then(() => {
    btn.innerText = "Copied!";
    setTimeout(() => {
      btn.innerText = "Copy";
    }, 1500);
  });
});
