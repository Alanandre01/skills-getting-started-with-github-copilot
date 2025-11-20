document.addEventListener("DOMContentLoaded", () => {
  const activitiesList = document.getElementById("activities-list");
  const activitySelect = document.getElementById("activity");
  const signupForm = document.getElementById("signup-form");
  const messageDiv = document.getElementById("message");

  // Function to fetch activities from API
  async function fetchActivities() {
    // helper to build initials for avatars
    function getInitials(email) {
      const local = (email || "").split("@")[0];
      const parts = local.replace(/[^a-zA-Z0-9.]/g, " ").split(/[.\s_]+/).filter(Boolean);
      const initials = parts.slice(0, 2).map(p => p[0].toUpperCase()).join("");
      return initials || (email ? email[0].toUpperCase() : "?");
    }

    try {
      const response = await fetch("/activities");
      const activities = await response.json();

      // Clear loading message
      activitiesList.innerHTML = "";
      // Reset activity select so we don't accumulate duplicate options on refresh
      activitySelect.innerHTML = '<option value="">-- Select an activity --</option>';

      // Populate activities list
      Object.entries(activities).forEach(([name, details]) => {
        const activityCard = document.createElement("div");
        activityCard.className = "activity-card";

        const spotsLeft = details.max_participants - details.participants.length;

        // render card with a participants section (empty UL will be filled below)
        activityCard.innerHTML = `
          <h4>${name}</h4>
          <p>${details.description}</p>
          <p><strong>Schedule:</strong> ${details.schedule}</p>
          <p><strong>Availability:</strong> ${spotsLeft} spots left</p>

          <div class="participants-section">
            <h5>Participants</h5>
            <ul class="participants-list" aria-label="Participants for ${name}"></ul>
            <p class="no-participants">No participants yet</p>
          </div>
        `;

        activitiesList.appendChild(activityCard);

        // populate participants list (pretty items with avatar + label + remove button)
        const participantsList = activityCard.querySelector(".participants-list");
        const noParticipantsP = activityCard.querySelector(".no-participants");

        if (details.participants && details.participants.length) {
          details.participants.forEach((p) => {
            const li = document.createElement("li");
            li.className = "participant-item";

            const avatar = document.createElement("span");
            avatar.className = "participant-avatar";
            avatar.textContent = getInitials(p);

            const label = document.createElement("span");
            label.className = "participant-label";
            label.textContent = p;

            // remove button to unregister participant
            const removeBtn = document.createElement("button");
            removeBtn.className = "participant-remove";
            removeBtn.setAttribute("aria-label", `Unregister ${p} from ${name}`);
            removeBtn.textContent = '🗑️';
            removeBtn.addEventListener("click", async () => {
              try {
                const resp = await fetch(
                  `/activities/${encodeURIComponent(name)}/participants?email=${encodeURIComponent(p)}`,
                  { method: "DELETE" }
                );
                const json = await resp.json();
                if (resp.ok) {
                  // refresh activities to reflect removal
                  fetchActivities();
                } else {
                  console.error("Failed to unregister:", json);
                }
              } catch (err) {
                console.error("Error unregistering:", err);
              }
            });

            li.appendChild(avatar);
            li.appendChild(label);
            li.appendChild(removeBtn);
            participantsList.appendChild(li);
          });
          noParticipantsP.style.display = "none";
        } else {
          noParticipantsP.style.display = "block";
        }

        // Add option to select dropdown
        const option = document.createElement("option");
        option.value = name;
        option.textContent = name;
        activitySelect.appendChild(option);
      });
    } catch (error) {
      activitiesList.innerHTML = "<p>Failed to load activities. Please try again later.</p>";
      console.error("Error fetching activities:", error);
    }
  }

  // Handle form submission
  signupForm.addEventListener("submit", async (event) => {
    event.preventDefault();

    const email = document.getElementById("email").value;
    const activity = document.getElementById("activity").value;

    try {
      const response = await fetch(
        `/activities/${encodeURIComponent(activity)}/signup?email=${encodeURIComponent(email)}`,
        {
          method: "POST",
        }
      );

      const result = await response.json();

      if (response.ok) {
        messageDiv.textContent = result.message;
        messageDiv.className = "message success";
        signupForm.reset();

        // Refresh activities to show the newly registered participant
        fetchActivities();
      } else {
        messageDiv.textContent = result.detail || "An error occurred";
        messageDiv.className = "message error";
      }

      messageDiv.classList.remove("hidden");

      // Hide message after 5 seconds
      setTimeout(() => {
        messageDiv.classList.add("hidden");
      }, 5000);
    } catch (error) {
      messageDiv.textContent = "Failed to sign up. Please try again.";
      messageDiv.className = "message error";
      messageDiv.classList.remove("hidden");
      console.error("Error signing up:", error);
    }
  });

  // Initialize app
  fetchActivities();
});
