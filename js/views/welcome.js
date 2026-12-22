import { startNewGoal, importPersonalData } from "../state.js";
import { showToast } from "../components.js";

export function renderWelcome(container) {
  container.innerHTML = `
    <main class="welcome-screen fade-in">
      <div></div>
      <div class="welcome-center">
        <div class="welcome-emblem" aria-hidden="true">
          <span></span><span></span><span></span>
          <span></span><span class="center"></span><span></span>
          <span></span><span></span><span></span>
        </div>
        <h1 class="welcome-wordmark">HARADA</h1>
        <p class="welcome-subtitle">Quiet discipline, built one action at a time.</p>
        <div class="welcome-actions">
          <button type="button" class="btn btn-primary btn-block" data-begin>Begin</button>
          <label class="btn btn-ghost btn-sm btn-block" style="cursor:pointer;">
            Restore from backup
            <input type="file" accept=".json,application/json" class="sr-only" data-welcome-import />
          </label>
        </div>
      </div>
      <footer class="welcome-footer">
        <div class="made-by-goob">made by goob</div>
      </footer>
    </main>
  `;

  container.querySelector("[data-begin]")?.addEventListener("click", () => {
    startNewGoal();
  });

  container.querySelector("[data-welcome-import]")?.addEventListener("change", async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const text = await file.text();
    const res = importPersonalData(text);
    if (res.ok) {
      showToast("Personal backup restored");
    } else {
      showToast(res.error || "Invalid backup file");
    }
  });
}
