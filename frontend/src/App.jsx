
import { useEffect, useState } from "react";
import "./App.css";

const API = "http://localhost:5000/api";

const foodImages = [
  "https://images.unsplash.com/photo-1546833999-b9f581a1996d?w=800",
  "https://images.unsplash.com/photo-1547592180-85f173990554?w=800",
  "https://images.unsplash.com/photo-1546069901-ba9599a7e63c?w=800",
];

const emptyPlan = {
  name: "",
  description: "",
  price: "",
  duration: "",
  mealsPerDay: "",
  isActive: true,
};

function monthlyPauseUsage(subscriptions) {
  const now = new Date();
  const year = now.getUTCFullYear();
  const month = now.getUTCMonth();

  const monthStart = Date.UTC(year, month, 1);
  const monthEnd = Date.UTC(year, month + 1, 0);

  let total = 0;

  subscriptions.forEach((subscription) => {
    (subscription.pauseHistory || []).forEach((pause) => {
      const start = new Date(pause.startDate);
      const end = new Date(pause.endDate);

      const startDay = Date.UTC(
        start.getUTCFullYear(),
        start.getUTCMonth(),
        start.getUTCDate()
      );

      const endDay = Date.UTC(
        end.getUTCFullYear(),
        end.getUTCMonth(),
        end.getUTCDate()
      );

      const overlapStart = Math.max(startDay, monthStart);
      const overlapEnd = Math.min(endDay, monthEnd);

      if (overlapStart <= overlapEnd) {
        total +=
          Math.floor((overlapEnd - overlapStart) / 86400000) + 1;
      }
    });
  });

  return total;
}

function App() {
  const [page, setPage] = useState("home");

  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");

  const [subscriber, setSubscriber] = useState(() => {
    try {
      return JSON.parse(localStorage.getItem("subscriber")) || null;
    } catch {
      return null;
    }
  });

  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState("");

  const [plans, setPlans] = useState([]);
  const [subscriptions, setSubscriptions] = useState([]);

  const [plansLoading, setPlansLoading] = useState(false);
  const [subscriptionsLoading, setSubscriptionsLoading] = useState(false);

  const [pauseDays, setPauseDays] = useState({});
  const [actionMessage, setActionMessage] = useState("");

  // ADMIN STATES
  const [adminPlans, setAdminPlans] = useState([]);
  const [adminPlansLoading, setAdminPlansLoading] = useState(false);
  const [planForm, setPlanForm] = useState(emptyPlan);
  const [editingPlanId, setEditingPlanId] = useState(null);
  const [adminMessage, setAdminMessage] = useState("");
  const [adminSaving, setAdminSaving] = useState(false);

  // ADMIN SUBSCRIBER STATES
  const [adminSubscribers, setAdminSubscribers] = useState([]);
  const [adminSubscribersLoading, setAdminSubscribersLoading] = useState(false);
  const [subscriberSearch, setSubscriberSearch] = useState("");

  const token = () => localStorage.getItem("token");

  // VERIFY EXISTING LOGIN AND ROLE
  useEffect(() => {
    const savedToken = localStorage.getItem("token");

    if (!savedToken) return;

    const verifyUser = async () => {
      try {
        const response = await fetch(`${API}/auth/protected`, {
          headers: {
            Authorization: `Bearer ${savedToken}`,
          },
        });

        const data = await response.json();

        if (!response.ok || !data.subscriber) {
          throw new Error("Session expired");
        }

        setSubscriber(data.subscriber);

        localStorage.setItem(
          "subscriber",
          JSON.stringify(data.subscriber)
        );
      } catch {
        localStorage.removeItem("token");
        localStorage.removeItem("subscriber");
        setSubscriber(null);
      }
    };

    verifyUser();
  }, []);

  // REGISTER
  const handleRegister = async (e) => {
    e.preventDefault();

    setLoading(true);
    setMessage("");

    try {
      const response = await fetch(`${API}/auth/register`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          name,
          email,
          password,
        }),
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || "Registration failed");
      }

      setMessage("Account created successfully. Please login.");

      setName("");
      setEmail("");
      setPassword("");

      setPage("login");
    } catch (error) {
      setMessage(error.message);
    } finally {
      setLoading(false);
    }
  };

  // LOGIN - ADMIN AND SUBSCRIBER
  const handleLogin = async (e) => {
    e.preventDefault();

    setLoading(true);
    setMessage("");

    try {
      const response = await fetch(`${API}/auth/login`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          email,
          password,
        }),
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || "Login failed");
      }

      localStorage.setItem("token", data.token);

      const profileResponse = await fetch(
        `${API}/auth/protected`,
        {
          headers: {
            Authorization: `Bearer ${data.token}`,
          },
        }
      );

      const profileData = await profileResponse.json();

      if (!profileResponse.ok || !profileData.subscriber) {
        throw new Error(
          profileData.message || "Could not verify account"
        );
      }

      const loggedInUser = profileData.subscriber;

      localStorage.setItem(
        "subscriber",
        JSON.stringify(loggedInUser)
      );

      setSubscriber(loggedInUser);

      setEmail("");
      setPassword("");

      if (loggedInUser.role === "admin") {
        setPage("admin");
      } else {
        setPage("dashboard");
      }
    } catch (error) {
      localStorage.removeItem("token");
      localStorage.removeItem("subscriber");

      setSubscriber(null);
      setMessage(error.message);
    } finally {
      setLoading(false);
    }
  };

  // FETCH SUBSCRIBER PLANS
  const fetchPlans = async () => {
    setPlansLoading(true);

    try {
      const response = await fetch(`${API}/plans`);
      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || "Could not load plans");
      }

      const allPlans = Array.isArray(data)
        ? data
        : data.plans || [];

      setPlans(
        allPlans.filter((plan) => plan.isActive !== false)
      );
    } catch (error) {
      setActionMessage(error.message);
    } finally {
      setPlansLoading(false);
    }
  };

  // FETCH SUBSCRIPTIONS
  const fetchSubscriptions = async () => {
    setSubscriptionsLoading(true);

    try {
      const response = await fetch(`${API}/subscriptions/my`, {
        headers: {
          Authorization: `Bearer ${token()}`,
        },
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(
          data.message || "Could not load subscriptions"
        );
      }

      setSubscriptions(
        Array.isArray(data)
          ? data
          : data.subscriptions || []
      );
    } catch (error) {
      setActionMessage(error.message);
    } finally {
      setSubscriptionsLoading(false);
    }
  };

  // FETCH ADMIN PLANS
  const fetchAdminPlans = async () => {
    setAdminPlansLoading(true);
    setAdminMessage("");

    try {
      const response = await fetch(`${API}/plans`, {
        headers: {
          Authorization: `Bearer ${token()}`,
        },
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(
          data.message || "Could not load admin plans"
        );
      }

      setAdminPlans(
        Array.isArray(data)
          ? data
          : data.plans || []
      );
    } catch (error) {
      setAdminMessage(error.message);
    } finally {
      setAdminPlansLoading(false);
    }
  };

  // FETCH ALL SUBSCRIBERS FOR ADMIN
  const fetchAdminSubscribers = async () => {
    setAdminSubscribersLoading(true);

    try {
      const response = await fetch(`${API}/admin/subscribers`, {
        headers: {
          Authorization: `Bearer ${token()}`,
        },
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(
          data.message || "Could not load subscribers"
        );
      }

      setAdminSubscribers(
        Array.isArray(data.subscribers)
          ? data.subscribers
          : []
      );
    } catch (error) {
      setAdminMessage(error.message);
    } finally {
      setAdminSubscribersLoading(false);
    }
  };

  // LOAD DASHBOARD DATA
  useEffect(() => {
    if (page === "dashboard" && subscriber) {
      fetchPlans();
      fetchSubscriptions();
    }

    if (
      page === "admin" &&
      subscriber?.role === "admin"
    ) {
      fetchAdminPlans();
      fetchAdminSubscribers();
    }
  }, [page, subscriber]);

  // CREATE SUBSCRIPTION
  const handleSubscribe = async (planId) => {
    setActionMessage("");

    try {
      const response = await fetch(`${API}/subscriptions`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token()}`,
        },
        body: JSON.stringify({
          planId,
        }),
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || "Subscription failed");
      }

      setActionMessage(
        "Successfully subscribed to your plan!"
      );

      await fetchSubscriptions();
    } catch (error) {
      setActionMessage(error.message);
    }
  };

  // PAUSE SUBSCRIPTION
  const handlePause = async (id) => {
    const days = Number(pauseDays[id]);

    if (
      !Number.isInteger(days) ||
      days < 1 ||
      days > 31
    ) {
      setActionMessage(
        "Enter a pause duration between 1 and 31 days."
      );
      return;
    }

    try {
      const response = await fetch(
        `${API}/subscriptions/${id}/pause`,
        {
          method: "PATCH",
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${token()}`,
          },
          body: JSON.stringify({
            days,
          }),
        }
      );

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || "Pause failed");
      }

      setActionMessage(
        data.message || "Subscription paused successfully!"
      );

      setPauseDays((old) => ({
        ...old,
        [id]: "",
      }));

      await fetchSubscriptions();
    } catch (error) {
      setActionMessage(error.message);
    }
  };

  // RESUME SUBSCRIPTION
  const handleResume = async (id) => {
    try {
      const response = await fetch(
        `${API}/subscriptions/${id}/resume`,
        {
          method: "PATCH",
          headers: {
            Authorization: `Bearer ${token()}`,
          },
        }
      );

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || "Resume failed");
      }

      setActionMessage(
        data.message || "Subscription resumed successfully!"
      );

      await fetchSubscriptions();
    } catch (error) {
      setActionMessage(error.message);
    }
  };

  // UPDATE PLAN FORM VALUES
  const handlePlanInput = (e) => {
    const { name, value, type, checked } = e.target;

    setPlanForm((old) => ({
      ...old,
      [name]: type === "checkbox" ? checked : value,
    }));
  };

  // CREATE OR UPDATE PLAN
  const handleSavePlan = async (e) => {
    e.preventDefault();

    setAdminMessage("");
    setAdminSaving(true);

    try {
      const planData = {
        name: planForm.name.trim(),
        description: planForm.description.trim(),
        price: Number(planForm.price),
        duration: Number(planForm.duration),
        mealsPerDay: Number(planForm.mealsPerDay),
        isActive: planForm.isActive,
      };

      if (
        !planData.name ||
        !planData.description ||
        !Number.isFinite(planData.price) ||
        planData.price <= 0 ||
        !Number.isInteger(planData.duration) ||
        planData.duration <= 0 ||
        !Number.isInteger(planData.mealsPerDay) ||
        planData.mealsPerDay <= 0
      ) {
        throw new Error(
          "Please enter valid values in all plan fields."
        );
      }

      const isEditing = Boolean(editingPlanId);

      const url = isEditing
        ? `${API}/plans/${editingPlanId}`
        : `${API}/plans`;

      const response = await fetch(url, {
        method: isEditing ? "PUT" : "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token()}`,
        },
        body: JSON.stringify(planData),
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(
          data.message ||
            (isEditing
              ? "Could not update plan"
              : "Could not create plan")
        );
      }

      setAdminMessage(
        isEditing
          ? "Plan updated successfully!"
          : "Plan created successfully!"
      );

      setPlanForm(emptyPlan);
      setEditingPlanId(null);

      await fetchAdminPlans();
    } catch (error) {
      setAdminMessage(error.message);
    } finally {
      setAdminSaving(false);
    }
  };

  // EDIT PLAN
  const handleEditPlan = (plan) => {
    setEditingPlanId(plan._id);

    setPlanForm({
      name: plan.name || "",
      description: plan.description || "",
      price: String(plan.price ?? ""),
      duration: String(plan.duration ?? ""),
      mealsPerDay: String(plan.mealsPerDay ?? ""),
      isActive: plan.isActive !== false,
    });

    setAdminMessage("");

    window.scrollTo({
      top: 0,
      behavior: "smooth",
    });
  };

  // CANCEL EDITING
  const handleCancelEdit = () => {
    setEditingPlanId(null);
    setPlanForm(emptyPlan);
    setAdminMessage("");
  };

  // DELETE PLAN
  const handleDeletePlan = async (planId) => {
    const confirmed = window.confirm(
      "Are you sure you want to delete this plan?"
    );

    if (!confirmed) return;

    setAdminMessage("");

    try {
      const response = await fetch(
        `${API}/plans/${planId}`,
        {
          method: "DELETE",
          headers: {
            Authorization: `Bearer ${token()}`,
          },
        }
      );

      const data = await response.json();

      if (!response.ok) {
        throw new Error(
          data.message || "Could not delete plan"
        );
      }

      setAdminMessage(
        data.message || "Plan deleted successfully!"
      );

      if (editingPlanId === planId) {
        handleCancelEdit();
      }

      await fetchAdminPlans();
    } catch (error) {
      setAdminMessage(error.message);
    }
  };

  // ACTIVATE OR DEACTIVATE PLAN
  const handleTogglePlanStatus = async (plan) => {
    setAdminMessage("");

    try {
      const updatedPlan = {
        name: plan.name,
        description: plan.description,
        price: Number(plan.price),
        duration: Number(plan.duration),
        mealsPerDay: Number(plan.mealsPerDay),
        isActive: plan.isActive === false,
      };

      const response = await fetch(
        `${API}/plans/${plan._id}`,
        {
          method: "PUT",
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${token()}`,
          },
          body: JSON.stringify(updatedPlan),
        }
      );

      const data = await response.json();

      if (!response.ok) {
        throw new Error(
          data.message || "Could not change plan status"
        );
      }

      setAdminMessage(
        updatedPlan.isActive
          ? "Plan activated successfully!"
          : "Plan deactivated successfully!"
      );

      await fetchAdminPlans();
    } catch (error) {
      setAdminMessage(error.message);
    }
  };

  // LOGOUT
  const handleLogout = () => {
    localStorage.removeItem("token");
    localStorage.removeItem("subscriber");

    setSubscriber(null);
    setSubscriptions([]);
    setPlans([]);
    setAdminPlans([]);
    setAdminSubscribers([]);
    setSubscriberSearch("");

    setPlanForm(emptyPlan);
    setEditingPlanId(null);

    setPage("home");
    setActionMessage("");
    setAdminMessage("");
    setMessage("");
  };

  const usedDays = monthlyPauseUsage(subscriptions);
  const remainingDays = Math.max(0, 5 - usedDays);

  const monthName = new Date().toLocaleString("en-IN", {
    month: "long",
    year: "numeric",
    timeZone: "UTC",
  });

  return (
    <div className="app">

      {/* NAVIGATION */}
      <nav className="navbar">
        <a
          className="logo"
          onClick={() => setPage("home")}
        >
          🍱 TiffinGo
        </a>

        <div className="nav-links">
          <button onClick={() => setPage("home")}>
            Home
          </button>

          {subscriber ? (
            <>
              {subscriber.role === "admin" ? (
                <button onClick={() => setPage("admin")}>
                  Admin Dashboard
                </button>
              ) : (
                <button onClick={() => setPage("dashboard")}>
                  Dashboard
                </button>
              )}

              <button
                className="nav-logout"
                onClick={handleLogout}
              >
                Logout
              </button>
            </>
          ) : (
            <>
              <button onClick={() => setPage("login")}>
                Login
              </button>

              <button
                className="nav-register"
                onClick={() => setPage("register")}
              >
                Register
              </button>
            </>
          )}
        </div>
      </nav>

      {/* HOME */}
      {page === "home" && (
        <>
          <section className="hero-section">
            <div className="hero-content">
              <span className="eyebrow">
                FRESH • HEALTHY • HOMEMADE
              </span>

              <h1>
                Good Food.
                <br />
                <span>Good Mood.</span>
              </h1>

              <p>
                Delicious homemade meals delivered to your doorstep.
                Enjoy fresh Indian food with flexible subscription plans.
              </p>

              <button
                className="primary-btn"
                onClick={() => setPage("register")}
              >
                Explore Our Plans →
              </button>

              <div className="hero-features">
                <span>🥗 Fresh meals</span>
                <span>🍱 Daily tiffins</span>
                <span>❤️ Made with care</span>
              </div>
            </div>

            <div className="hero-image">
              <img
                src={foodImages[0]}
                alt="Delicious Indian thali meal"
              />

              <div className="image-label">
                <span>🍃</span>
                <div>
                  <strong>Freshly prepared</strong>
                  <small>Every meal, every day</small>
                </div>
              </div>
            </div>
          </section>

          <section className="home-intro">
            <span className="eyebrow">WHY TIFFINGO?</span>

            <h2>Homemade happiness in every bite.</h2>

            <p>
              Enjoy convenient meals, flexible subscriptions and
              delicious food prepared with care.
            </p>

            <div className="feature-grid">
              <div className="feature-card">
                <span>🥬</span>
                <h3>Fresh Ingredients</h3>
                <p>
                  Enjoy tasty meals made with fresh ingredients.
                </p>
              </div>

              <div className="feature-card">
                <span>🍛</span>
                <h3>Homestyle Food</h3>
                <p>
                  Comforting Indian meals for everyday enjoyment.
                </p>
              </div>

              <div className="feature-card">
                <span>📅</span>
                <h3>Flexible Plans</h3>
                <p>
                  Manage your subscription with pause options.
                </p>
              </div>
            </div>
          </section>
        </>
      )}

      {/* REGISTER */}
      {page === "register" && (
        <section className="auth-page">
          <div className="auth-image">
            <img
              src={foodImages[1]}
              alt="Fresh Indian food"
            />
            <h2>Fresh food, happy living!</h2>
          </div>

          <div className="auth-card">
            <span className="eyebrow">JOIN TIFFINGO</span>

            <h1>Create your account</h1>

            <p>Register to enjoy our homemade meals.</p>

            <form onSubmit={handleRegister}>
              <label>Full Name</label>

              <input
                type="text"
                placeholder="Enter your name"
                value={name}
                onChange={(e) => setName(e.target.value)}
                required
              />

              <label>Email Address</label>

              <input
                type="email"
                placeholder="Enter your email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                required
              />

              <label>Password</label>

              <input
                type="password"
                placeholder="Create a password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                minLength={6}
                required
              />

              <button
                className="primary-btn full-btn"
                disabled={loading}
              >
                {loading
                  ? "Creating account..."
                  : "Create Account"}
              </button>
            </form>

            {message && (
              <p className="message">{message}</p>
            )}

            <p>
              Already registered?{" "}
              <button
                className="text-btn"
                onClick={() => setPage("login")}
              >
                Login
              </button>
            </p>
          </div>
        </section>
      )}

      {/* LOGIN */}
      {page === "login" && (
        <section className="auth-page">
          <div className="auth-image">
            <img
              src={foodImages[2]}
              alt="Healthy meal"
            />

            <h2>Your favourite meals await!</h2>
          </div>

          <div className="auth-card">
            <span className="eyebrow">WELCOME BACK</span>

            <h1>Account Login</h1>

            <p>
              Login to access your TiffinGo account.
            </p>

            <form onSubmit={handleLogin}>
              <label>Email Address</label>

              <input
                type="email"
                placeholder="Enter your email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                required
              />

              <label>Password</label>

              <input
                type="password"
                placeholder="Enter your password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                required
              />

              <button
                className="primary-btn full-btn"
                disabled={loading}
              >
                {loading ? "Logging in..." : "Login"}
              </button>
            </form>

            {message && (
              <p className="message">{message}</p>
            )}

            <p>
              New to TiffinGo?{" "}
              <button
                className="text-btn"
                onClick={() => setPage("register")}
              >
                Register
              </button>
            </p>
          </div>
        </section>
      )}

      {/* SUBSCRIBER DASHBOARD */}
      {page === "dashboard" &&
        subscriber &&
        subscriber.role !== "admin" && (
          <main className="dashboard">

            <section className="dashboard-heading">
              <div>
                <span className="eyebrow">
                  YOUR TIFFINGO ACCOUNT
                </span>

                <h1>Hello, {subscriber.name}! 👋</h1>

                <p>Let's make today delicious.</p>
              </div>

              <div className="dashboard-emoji">🍱</div>
            </section>

            {/* MONTHLY PAUSE SUMMARY */}
            <section className="pause-summary">
              <div>
                <span className="eyebrow">
                  YOUR MONTHLY PAUSE ALLOWANCE
                </span>

                <h2>{monthName}</h2>

                <p>
                  You have used {usedDays} out of 5 allowed pause days.
                </p>

                <div className="progress-track">
                  <div
                    className="progress-fill"
                    style={{
                      width: `${Math.min(
                        100,
                        (usedDays / 5) * 100
                      )}%`,
                    }}
                  />
                </div>

                <strong>
                  {remainingDays} pause days remaining
                </strong>
              </div>

              <div className="pause-number">
                {usedDays}/5
              </div>
            </section>

            {/* PLANS */}
            <section className="dashboard-section">
              <div className="section-heading">
                <div>
                  <span className="eyebrow">
                    CHOOSE YOUR FAVOURITE
                  </span>

                  <h2>Our Tiffin Plans</h2>
                </div>

                <span className="section-icon">🥘</span>
              </div>

              {plansLoading && <p>Loading plans...</p>}

              <div className="plan-grid">
                {plans.map((plan, index) => (
                  <div
                    className="plan-card"
                    key={plan._id}
                  >
                    <img
                      src={foodImages[index % foodImages.length]}
                      alt={plan.name}
                    />

                    <div className="plan-content">
                      <span className="plan-tag">
                        FRESH MEALS
                      </span>

                      <h3>{plan.name}</h3>

                      <p>{plan.description}</p>

                      <div className="plan-price">
                        ₹{plan.price}
                        <small> / plan</small>
                      </div>

                      <p>📅 {plan.duration} days</p>

                      <p>
                        🍽️ {plan.mealsPerDay} meals per day
                      </p>

                      <button
                        className="primary-btn full-btn"
                        onClick={() =>
                          handleSubscribe(plan._id)
                        }
                      >
                        Subscribe Now
                      </button>
                    </div>
                  </div>
                ))}
              </div>

              {!plansLoading && plans.length === 0 && (
                <p>No active plans available currently.</p>
              )}
            </section>

            {/* MY SUBSCRIPTIONS */}
            <section className="dashboard-section">
              <div className="section-heading">
                <div>
                  <span className="eyebrow">
                    MANAGE YOUR MEALS
                  </span>

                  <h2>My Subscriptions</h2>
                </div>

                <button
                  className="refresh-btn"
                  onClick={fetchSubscriptions}
                >
                  ↻ Refresh
                </button>
              </div>

              {subscriptionsLoading && (
                <p>Loading subscriptions...</p>
              )}

              {!subscriptionsLoading &&
                subscriptions.length === 0 && (
                  <div className="empty-state">
                    <span>🍱</span>
                    <h3>No subscriptions yet</h3>
                    <p>
                      Choose a tiffin plan to get started.
                    </p>
                  </div>
                )}

              <div className="subscription-grid">
                {subscriptions.map((subscription) => (
                  <div
                    className="subscription-card"
                    key={subscription._id}
                  >
                    <div className="subscription-top">
                      <span className="subscription-icon">
                        🍛
                      </span>

                      <span
                        className={`status ${subscription.status}`}
                      >
                        {subscription.status}
                      </span>
                    </div>

                    <h3>
                      {subscription.plan?.name || "Tiffin Plan"}
                    </h3>

                    <p>
                      Created:{" "}
                      {subscription.createdAt
                        ? new Date(
                            subscription.createdAt
                          ).toLocaleDateString()
                        : "Not available"}
                    </p>

                    <h4>Pause History</h4>

                    {subscription.pauseHistory?.length > 0 ? (
                      subscription.pauseHistory.map(
                        (pause, index) => (
                          <p key={pause._id || index}>
                            📅{" "}
                            {new Date(
                              pause.startDate
                            ).toLocaleDateString()}
                            {" – "}
                            {new Date(
                              pause.endDate
                            ).toLocaleDateString()}
                            {" "}({pause.days} days)
                          </p>
                        )
                      )
                    ) : (
                      <p>No pause history yet.</p>
                    )}

                    {subscription.status === "active" && (
                      <div className="pause-controls">
                        <input
                          type="number"
                          min="1"
                          max="31"
                          placeholder="Pause days"
                          value={
                            pauseDays[subscription._id] || ""
                          }
                          onChange={(e) =>
                            setPauseDays((old) => ({
                              ...old,
                              [subscription._id]: e.target.value,
                            }))
                          }
                        />

                        <button
                          className="pause-btn"
                          onClick={() =>
                            handlePause(subscription._id)
                          }
                        >
                          Pause Plan
                        </button>
                      </div>
                    )}

                    {subscription.status === "paused" && (
                      <button
                        className="primary-btn full-btn"
                        onClick={() =>
                          handleResume(subscription._id)
                        }
                      >
                        Resume Plan
                      </button>
                    )}
                  </div>
                ))}
              </div>
            </section>

            {actionMessage && (
              <div className="action-message">
                {actionMessage}
              </div>
            )}
          </main>
        )}

      {/* ADMIN DASHBOARD */}
      {page === "admin" &&
        subscriber?.role === "admin" && (
          <main className="dashboard">

            <section className="dashboard-heading">
              <div>
                <span className="eyebrow">
                  TIFFINGO MANAGEMENT
                </span>

                <h1>Welcome, Admin! 👋</h1>

                <p>
                  Manage your tiffin subscription plans and subscribers here.
                </p>
              </div>

              <div className="dashboard-emoji">⚙️</div>
            </section>

            {/* ADMIN PLAN FORM */}
            <section className="dashboard-section admin-form-card">
              <div className="section-heading">
                <div>
                  <span className="eyebrow">
                    PLAN MANAGEMENT
                  </span>

                  <h2>
                    {editingPlanId
                      ? "Edit Tiffin Plan"
                      : "Create New Plan"}
                  </h2>
                </div>
              </div>

              <form
                className="admin-form"
                onSubmit={handleSavePlan}
              >
                <label>Plan Name</label>

                <input
                  type="text"
                  name="name"
                  placeholder="Example: Basic Veg Plan"
                  value={planForm.name}
                  onChange={handlePlanInput}
                  required
                />

                <label>Description</label>

                <textarea
                  name="description"
                  placeholder="Describe the tiffin plan"
                  value={planForm.description}
                  onChange={handlePlanInput}
                  rows="3"
                  required
                />

                <div className="admin-form-grid">
                  <div>
                    <label>Price (₹)</label>

                    <input
                      type="number"
                      name="price"
                      min="1"
                      placeholder="1500"
                      value={planForm.price}
                      onChange={handlePlanInput}
                      required
                    />
                  </div>

                  <div>
                    <label>Duration (Days)</label>

                    <input
                      type="number"
                      name="duration"
                      min="1"
                      placeholder="30"
                      value={planForm.duration}
                      onChange={handlePlanInput}
                      required
                    />
                  </div>

                  <div>
                    <label>Meals Per Day</label>

                    <input
                      type="number"
                      name="mealsPerDay"
                      min="1"
                      placeholder="2"
                      value={planForm.mealsPerDay}
                      onChange={handlePlanInput}
                      required
                    />
                  </div>
                </div>

                <label className="admin-checkbox">
                  <input
                    type="checkbox"
                    name="isActive"
                    checked={planForm.isActive}
                    onChange={handlePlanInput}
                  />

                  Plan is active and available to subscribers
                </label>

                <div className="admin-form-actions">
                  <button
                    className="primary-btn"
                    type="submit"
                    disabled={adminSaving}
                  >
                    {adminSaving
                      ? "Saving..."
                      : editingPlanId
                        ? "Update Plan"
                        : "Create Plan"}
                  </button>

                  {editingPlanId && (
                    <button
                      className="refresh-btn"
                      type="button"
                      onClick={handleCancelEdit}
                    >
                      Cancel Editing
                    </button>
                  )}
                </div>
              </form>

              {adminMessage && (
                <div className="action-message">
                  {adminMessage}
                </div>
              )}
            </section>

            {/* ADMIN PLAN LIST */}
            <section className="dashboard-section">
              <div className="section-heading">
                <div>
                  <span className="eyebrow">
                    AVAILABLE AND INACTIVE PLANS
                  </span>

                  <h2>Manage Tiffin Plans</h2>
                </div>

                <button
                  className="refresh-btn"
                  onClick={fetchAdminPlans}
                >
                  ↻ Refresh
                </button>
              </div>

              {adminPlansLoading && (
                <p>Loading admin plans...</p>
              )}

              {!adminPlansLoading &&
                adminPlans.length === 0 && (
                  <div className="empty-state">
                    <span>🥘</span>
                    <h3>No plans available</h3>
                    <p>Create your first tiffin plan above.</p>
                  </div>
                )}

              <div className="admin-plan-list">
                {adminPlans.map((plan) => (
                  <div
                    className="admin-plan-row"
                    key={plan._id}
                  >
                    <div className="admin-plan-details">
                      <h3>{plan.name}</h3>

                      <p>{plan.description}</p>

                      <p>
                        ₹{plan.price} | {plan.duration} days |
                        {" "}{plan.mealsPerDay} meals per day
                      </p>

                      <span
                        className={`status ${
                          plan.isActive === false
                            ? "paused"
                            : "active"
                        }`}
                      >
                        {plan.isActive === false
                          ? "Inactive"
                          : "Active"}
                      </span>
                    </div>

                    <div className="admin-plan-actions">
                      <button
                        className="refresh-btn"
                        onClick={() => handleEditPlan(plan)}
                      >
                        Edit
                      </button>

                      <button
                        className="pause-btn"
                        onClick={() =>
                          handleTogglePlanStatus(plan)
                        }
                      >
                        {plan.isActive === false
                          ? "Activate"
                          : "Deactivate"}
                      </button>

                      <button
                        className="danger-btn"
                        onClick={() =>
                          handleDeletePlan(plan._id)
                        }
                      >
                        Delete
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            </section>

            {/* ADMIN SUBSCRIBER MANAGEMENT */}
            <section className="dashboard-section">
              <div className="section-heading">
                <div>
                  <span className="eyebrow">
                    CUSTOMER ACCOUNTS
                  </span>

                  <h2>Manage Subscribers</h2>

                  <p>
                    View registered subscribers and their subscription details.
                  </p>
                </div>

                <button
                  type="button"
                  className="refresh-btn"
                  onClick={fetchAdminSubscribers}
                  disabled={adminSubscribersLoading}
                >
                  {adminSubscribersLoading
                    ? "Refreshing..."
                    : "↻ Refresh"}
                </button>
              </div>

              {/* SEARCH SUBSCRIBERS */}
              <input
                type="search"
                placeholder="Search by subscriber name or email"
                value={subscriberSearch}
                onChange={(e) =>
                  setSubscriberSearch(e.target.value)
                }
              />

              <p>
                Total registered subscribers:{" "}
                <strong>{adminSubscribers.length}</strong>
              </p>

              {adminSubscribersLoading && (
                <p>Loading subscribers...</p>
              )}

              {!adminSubscribersLoading &&
                adminSubscribers.length === 0 && (
                  <div className="empty-state">
                    <span>👥</span>
                    <h3>No subscribers found</h3>
                    <p>
                      Registered subscriber accounts will appear here.
                    </p>
                  </div>
                )}

              {/* SUBSCRIBER LIST */}
              {!adminSubscribersLoading &&
                adminSubscribers.length > 0 && (
                  <div className="subscription-grid">

                    {adminSubscribers
                      .filter((item) => {
                        const search =
                          subscriberSearch.trim().toLowerCase();

                        return (
                          !search ||
                          item.name?.toLowerCase().includes(search) ||
                          item.email?.toLowerCase().includes(search)
                        );
                      })
                      .map((item) => (
                        <div
                          className="subscription-card"
                          key={item._id}
                        >

                          <div className="subscription-top">
                            <span className="subscription-icon">
                              👤
                            </span>

                            <span className="status active">
                              Subscriber
                            </span>
                          </div>

                          <h3>
                            {item.name || "Unnamed subscriber"}
                          </h3>

                          <p>
                            <strong>Email:</strong> {item.email}
                          </p>

                          <p>
                            <strong>Registered:</strong>{" "}
                            {item.createdAt
                              ? new Date(
                                  item.createdAt
                                ).toLocaleDateString()
                              : "Not available"}
                          </p>

                          <h4>
                            Subscriptions ({item.subscriptions?.length || 0})
                          </h4>

                          {item.subscriptions?.length > 0 ? (
                            item.subscriptions.map((subscription) => (
                              <div key={subscription._id}>

                                <p>
                                  <strong>Plan:</strong>{" "}
                                  {subscription.plan?.name ||
                                    "Plan unavailable"}
                                </p>

                                {subscription.plan && (
                                  <p>
                                    ₹{subscription.plan.price} |{" "}
                                    {subscription.plan.duration} days |{" "}
                                    {subscription.plan.mealsPerDay} meals/day
                                  </p>
                                )}

                                <p>
                                  <strong>Status:</strong>{" "}
                                  <span
                                    className={`status ${
                                      subscription.status || ""
                                    }`}
                                  >
                                    {subscription.status || "Unknown"}
                                  </span>
                                </p>

                                <p>
                                  <strong>Subscribed:</strong>{" "}
                                  {subscription.createdAt
                                    ? new Date(
                                        subscription.createdAt
                                      ).toLocaleDateString()
                                    : "Not available"}
                                </p>

                                {subscription.pauseHistory?.length > 0 && (
                                  <>
                                    <h4>Pause History</h4>

                                    {subscription.pauseHistory.map(
                                      (pause, index) => (
                                        <p key={pause._id || index}>
                                          {new Date(
                                            pause.startDate
                                          ).toLocaleDateString()}
                                          {" – "}
                                          {new Date(
                                            pause.endDate
                                          ).toLocaleDateString()}
                                          {" "}({pause.days} days)
                                        </p>
                                      )
                                    )}
                                  </>
                                )}

                                <hr />
                              </div>
                            ))
                          ) : (
                            <p>No subscriptions yet.</p>
                          )}

                        </div>
                      ))}

                  </div>
                )}

              {/* NO SEARCH RESULTS */}
              {!adminSubscribersLoading &&
                adminSubscribers.length > 0 &&
                adminSubscribers.filter((item) => {
                  const search =
                    subscriberSearch.trim().toLowerCase();

                  return (
                    !search ||
                    item.name?.toLowerCase().includes(search) ||
                    item.email?.toLowerCase().includes(search)
                  );
                }).length === 0 && (
                  <div className="empty-state">
                    <h3>No matching subscribers</h3>
                    <p>
                      Try another name or email address.
                    </p>
                  </div>
                )}

            </section>

          </main>
        )}

      {/* INVALID DASHBOARD ACCESS */}
      {(page === "admin" || page === "dashboard") &&
        !subscriber && (
          <section className="empty-state">
            <h2>Please login first.</h2>

            <button
              className="primary-btn"
              onClick={() => setPage("login")}
            >
              Go to Login
            </button>
          </section>
        )}

      {/* FOOTER */}
      <footer className="footer">
        <h2>🍱 TiffinGo</h2>

        <p>
          Fresh meals. Happy moments. Every day.
        </p>

        <small>
          © 2026 TiffinGo. All rights reserved.
        </small>
      </footer>

    </div>
  );
}

export default App;
