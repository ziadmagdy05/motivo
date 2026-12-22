"use client";

import Link from "next/link";
import { useCallback, useEffect, useRef, useState, type FormEvent } from "react";
import { io } from "socket.io-client";
import "./support.css";

type User = {
  _id?: string;
  id?: string;
  sub?: string;
  name?: string;
  role: string;
};

type Message = {
  senderId: string;
  senderRole: string;
  text: string;
  timestamp: string;
};

type Ticket = {
  _id: string;
  userId: string;
  subject: string;
  reservationId: string | null;
  status: string;
  messages: Message[];
  updatedAt: string;
};

type Reservation = {
  _id: string;
  vehicleName: string;
};

async function api<T>(
  path: string,
  method = "GET",
  body?: object
): Promise<T> {
  const res = await fetch(`/api/backend/${path}`, {
    method,
    cache: "no-store",
    headers: { "Content-Type": "application/json" },
    body: body ? JSON.stringify(body) : undefined,
  });

  const data = await res.json().catch(() => null);

  if (!res.ok) {
    throw new Error(
      Array.isArray(data?.message)
        ? data.message.join(", ")
        : data?.message || `Request failed (${res.status})`
    );
  }

  return data as T;
}

export default function SupportPanel({
  adminMode = false,
}: {
  adminMode?: boolean;
}) {
  const [user, setUser] = useState<User | null>(null);
  const [access, setAccess] = useState("checking");
  const [tickets, setTickets] = useState<Ticket[]>([]);
  const [reservations, setReservations] = useState<Reservation[]>([]);
  const [selectedId, setSelectedId] = useState("");
  const [filter, setFilter] = useState("all");
  const [subject, setSubject] = useState("");
  const [reservationId, setReservationId] = useState("");
  const [initialMessage, setInitialMessage] = useState("");
  const [text, setText] = useState("");
  const [creating, setCreating] = useState(false);
  const [connection, setConnection] = useState("OFFLINE");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  const bottomRef = useRef<HTMLDivElement>(null);
  const requestId = useRef(0);

  const selected = tickets.find(ticket => ticket._id === selectedId);

  useEffect(() => {
    let cancelled = false;

    async function checkSession() {
      try {
        const res = await fetch("/api/session", {
          cache: "no-store",
        });

        const data = await res.json();

        const currentUser = data?.user;

        if (!res.ok || !currentUser) {
          throw new Error("Sign in required");
        }

        if (adminMode && currentUser.role !== "admin") {
          throw new Error("Admin access required");
        }

        if (!adminMode && currentUser.role !== "customer") {
          if (!cancelled) setAccess("admin");
          return;
        }

        if (!cancelled) {
          setUser(currentUser);
          setAccess("allowed");
        }
      } catch {
        if (!cancelled) setAccess("denied");
      }
    }

    checkSession();

    return () => {
      cancelled = true;
    };
  }, [adminMode]);

  const loadTickets = useCallback(async () => {
    const id = ++requestId.current;
    const data = await api<Ticket[]>("support-tickets");

    if (id !== requestId.current) return;

    setTickets(data);

    setSelectedId(previous => {
      if (previous && data.some(ticket => ticket._id === previous)) {
        return previous;
      }

      return data[0]?._id || "";
    });
  }, []);

  useEffect(() => {
    if (access !== "allowed") return;

    let stopped = false;
    let timer: ReturnType<typeof setTimeout>;

    async function refreshTickets() {
      try {
        await loadTickets();
      } catch (err) {
        if (!stopped) {
          setError(
            err instanceof Error ? err.message : "Failed to load tickets"
          );
        }
      } finally {
        if (!stopped) {
          timer = setTimeout(refreshTickets, 10000);
        }
      }
    }

    refreshTickets();

    if (!adminMode) {
      api<Reservation[]>("reservations")
        .then(data => {
          if (!stopped) setReservations(data);
        })
        .catch(() => {});
    }

    return () => {
      stopped = true;
      clearTimeout(timer);
      requestId.current++;
    };
  }, [access, adminMode, loadTickets]);

  // AUTHENTICATED WEBSOCKET CONNECTION
  useEffect(() => {
    if (access !== "allowed" || !selectedId) {
      setConnection("OFFLINE");
      return;
    }

    setConnection("CONNECTING");

    const socket = io(
      `${process.env.NEXT_PUBLIC_SUPPORT_SOCKET_URL || "http://localhost:4012"}/support-live`,
      {
        path: "/support-socket.io",
        transports: ["websocket"],
        withCredentials: true,
        reconnection: true,
      }
    );

    socket.on("connect", () => {
      socket.timeout(5000).emit(
        "joinTicket",
        { ticketId: selectedId },
        (
          err: Error | null,
          response?: { joined: boolean; ticketId: string }
        ) => {
          if (!err && response?.joined) {
            setConnection("LIVE");
            loadTickets().catch(() => {});
          } else {
            setConnection("JOIN FAILED");
          }
        }
      );
    });

    socket.on(
      "newMessage",
      (event: { ticketId: string; message: Message }) => {
        if (event.ticketId === selectedId) {
          loadTickets().catch(err => setError(err.message));
        }
      }
    );

    socket.on("connect_error", () => {
      setConnection("CONNECTION ERROR");
    });

    socket.on("exception", () => {
      setConnection("ACCESS ERROR");
    });

    socket.on("disconnect", () => {
      setConnection("OFFLINE");
    });

    return () => {
      socket.removeAllListeners();
      socket.disconnect();
    };
  }, [access, selectedId, loadTickets]);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({
      behavior: "smooth",
      block: "nearest",
    });
  }, [selectedId, selected?.messages.length]);

  async function createTicket(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();

    setBusy(true);
    setError("");

    try {
      const ticket = await api<Ticket>("support-tickets", "POST", {
        subject: subject.trim(),
        message: initialMessage.trim(),
        ...(reservationId ? { reservationId } : {}),
      });

      setSubject("");
      setReservationId("");
      setInitialMessage("");
      setCreating(false);
      setFilter("all");

      await loadTickets();
      setSelectedId(ticket._id);
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Ticket creation failed"
      );
    } finally {
      setBusy(false);
    }
  }

  async function sendMessage(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();

    if (!selectedId || !text.trim() || busy) return;

    setBusy(true);
    setError("");

    try {
      await api(
        `support-tickets/${selectedId}/messages`,
        "POST",
        { text: text.trim() }
      );

      setText("");
      await loadTickets();
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Could not send message"
      );
    } finally {
      setBusy(false);
    }
  }

  async function closeTicket() {
    if (!selectedId || !window.confirm("Close this support ticket?")) {
      return;
    }

    setBusy(true);
    setError("");

    try {
      await api(`support-tickets/${selectedId}/close`, "PATCH");
      await loadTickets();
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Could not close ticket"
      );
    } finally {
      setBusy(false);
    }
  }

  if (access !== "allowed") {
    return (
      <main className="support-page">
        <h1>
          {access === "checking"
            ? "VERIFYING ACCESS..."
            : access === "admin"
              ? "SUPPORT MANAGEMENT"
              : "SIGN IN REQUIRED"}
        </h1>

        {access === "admin" ? (
          <Link href="/admin/support" className="support-button">
            OPEN ADMIN SUPPORT
          </Link>
        ) : access === "denied" && (
          <Link href="/login" className="support-button">
            SIGN IN
          </Link>
        )}
      </main>
    );
  }

  const filteredTickets = tickets.filter(
    ticket => filter === "all" || ticket.status === filter
  );

  return (
    <main className="support-page">

      <header className="support-header">
        <div>
          <Link
            href={adminMode ? "/admin" : "/dashboard"}
            className="support-back"
          >
            &larr; {adminMode ? "ADMIN DASHBOARD" : "MY ACCOUNT"}
          </Link>

          <h1>{adminMode ? "SUPPORT DESK." : "YOUR CONCIERGE."}</h1>

          <p>
            {adminMode
              ? "CUSTOMER CONVERSATIONS AND TICKET MANAGEMENT."
              : "PERSONAL ASSISTANCE. EVERY STEP OF YOUR JOURNEY."}
          </p>
        </div>

        {!adminMode && (
          <button
            className="support-button"
            onClick={() => setCreating(!creating)}
          >
            {creating ? "CANCEL" : "+ NEW CONVERSATION"}
          </button>
        )}
      </header>

      <div className="support-stats">
        <article>
          <span>TOTAL CONVERSATIONS</span>
          <strong>{tickets.length}</strong>
        </article>

        <article>
          <span>OPEN</span>
          <strong>
            {tickets.filter(ticket => ticket.status === "open").length}
          </strong>
        </article>

        <article>
          <span>RESOLVED</span>
          <strong>
            {tickets.filter(ticket => ticket.status === "closed").length}
          </strong>
        </article>
      </div>

      {error && <div className="support-error">{error}</div>}

      {creating && !adminMode && (
        <section className="support-create">
          <h2>START A CONVERSATION</h2>

          <form onSubmit={createTicket}>
            <div className="support-create-grid">
              <label>
                SUBJECT

                <input
                  required
                  minLength={3}
                  maxLength={100}
                  value={subject}
                  onChange={e => setSubject(e.target.value)}
                  placeholder="HOW CAN WE HELP?"
                />
              </label>

              <label>
                RELATED RESERVATION (OPTIONAL)

                <select
                  value={reservationId}
                  onChange={e => setReservationId(e.target.value)}
                >
                  <option value="">GENERAL INQUIRY</option>

                  {reservations.map(reservation => (
                    <option key={reservation._id} value={reservation._id}>
                      {reservation.vehicleName}
                    </option>
                  ))}
                </select>
              </label>
            </div>

            <label>
              MESSAGE

              <textarea
                required
                rows={4}
                maxLength={1000}
                value={initialMessage}
                onChange={e => setInitialMessage(e.target.value)}
                placeholder="TELL US WHAT YOU NEED..."
              />
            </label>

            <button
              className="support-button"
              disabled={busy}
            >
              {busy ? "CREATING..." : "START CONVERSATION"}
            </button>
          </form>
        </section>
      )}

      <section className="support-workspace">

        <aside className="support-sidebar">
          <div className="support-sidebar-header">
            <h2>INBOX</h2>

            <button
              className="support-small"
              onClick={() =>
                loadTickets().catch(err => setError(err.message))
              }
            >
              REFRESH
            </button>
          </div>

          <div className="support-filters">
            {["all", "open", "closed"].map(status => (
              <button
                key={status}
                className={filter === status ? "active" : ""}
                onClick={() => setFilter(status)}
              >
                {status}
              </button>
            ))}
          </div>

          <div className="support-ticket-list">
            {filteredTickets.map(ticket => (
              <button
                key={ticket._id}
                className={`support-ticket ${
                  selectedId === ticket._id ? "selected" : ""
                }`}
                onClick={() => {
                  setSelectedId(ticket._id);
                  setText("");
                  setError("");
                }}
              >
                <span className={`support-badge ${ticket.status}`}>
                  {ticket.status}
                </span>

                <h3>{ticket.subject}</h3>

                <p>
                  {ticket.messages[ticket.messages.length - 1]?.text ||
                    "NO MESSAGES"}
                </p>
              </button>
            ))}

            {!filteredTickets.length && (
              <p className="support-empty">NO CONVERSATIONS FOUND.</p>
            )}
          </div>
        </aside>

        <section className="support-chat">
          {selected ? (
            <>
              <header className="support-chat-header">
                <div>
                  <h2>{selected.subject}</h2>

                  <div className="support-connection">
                    <span className={
                      connection === "LIVE" ? "online" : "offline"
                    } />

                    {connection === "LIVE"
                      ? "LIVE CONNECTION"
                      : connection}
                  </div>
                </div>

                {selected.status === "open" && (
                  <button
                    className="support-small"
                    disabled={busy}
                    onClick={closeTicket}
                  >
                    CLOSE TICKET
                  </button>
                )}
              </header>

              <div className="support-messages">
                {selected.messages.map((message, index) => {
                  const userId = user?.id || user?._id || user?.sub;

                  const mine = userId
                    ? message.senderId === userId
                    : message.senderRole === user?.role;

                  return (
                    <div
                      key={`${message.timestamp}-${index}`}
                      className={`support-message-row ${mine ? "mine" : ""}`}
                    >
                      <div className="support-bubble">
                        <span className="support-sender">
                          {message.senderRole === "admin"
                            ? "MOTIVO SUPPORT"
                            : mine ? "YOU" : "CUSTOMER"}
                        </span>

                        <p>{message.text}</p>

                        <time>
                          {new Date(message.timestamp).toLocaleTimeString(
                            [],
                            {
                              hour: "2-digit",
                              minute: "2-digit",
                            }
                          )}
                        </time>
                      </div>
                    </div>
                  );
                })}

                <div ref={bottomRef} />
              </div>

              {selected.status === "open" ? (
                <form className="support-composer" onSubmit={sendMessage}>
                  <input
                    value={text}
                    onChange={e => setText(e.target.value)}
                    maxLength={1000}
                    placeholder="WRITE YOUR MESSAGE..."
                  />

                  <button
                    className="support-button"
                    disabled={busy || !text.trim()}
                  >
                    SEND &rarr;
                  </button>
                </form>
              ) : (
                <div className="support-closed">
                  THIS CONVERSATION HAS BEEN CLOSED.
                </div>
              )}
            </>
          ) : (
            <div className="support-placeholder">
              <h2>MOTIVO.</h2>
              <p>SELECT A CONVERSATION TO GET STARTED.</p>
            </div>
          )}
        </section>
      </section>
    </main>
  );
}
