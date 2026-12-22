import { areas } from "../../data";
import { Snapshot } from "../../snapshot";

export const dynamic = "force-static";
export const revalidate = 60;

export default function Page() { return <Snapshot area={areas.operations} />; }
