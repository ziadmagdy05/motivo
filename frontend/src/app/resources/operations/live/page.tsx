import { areas } from "../../data";
import { LiveReport } from "../../live";

export const dynamic = "force-dynamic";

export default function Page() { return <LiveReport area={areas.operations} />; }
