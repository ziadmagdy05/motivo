"use client";

import { useEffect, useState } from "react";
import { io } from "socket.io-client";

export default function useVehicleUpdates(
  onUpdate: () => void,
  enabled = true
) {
  const [connection, setConnection] = useState("CONNECTING");

  useEffect(() => {
    if (!enabled) return;

    const gateway =
      process.env.NEXT_PUBLIC_GATEWAY_URL ||
      "http://localhost:4000";

    const socket = io(
      `${gateway.replace(/\/$/, "")}/vehicles-live`,
      {
        path: "/socket.io/",
        transports: ["websocket"],
        reconnection: true,
      }
    );

    socket.on("connect", () => {
      setConnection("CONNECTED");
      onUpdate();
    });

    socket.on("disconnect", () => {
      setConnection("DISCONNECTED");
    });

    socket.on("connect_error", () => {
      setConnection("RECONNECTING");
    });

    socket.on("vehicleUpdated", () => {
      onUpdate();
    });

    return () => {
      socket.disconnect();
    };
  }, [onUpdate, enabled]);

  return connection;
}
