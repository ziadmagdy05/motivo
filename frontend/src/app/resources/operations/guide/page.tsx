import { areas } from "../../data";
import { Guide } from "../../ui";

export const dynamic = "force-static";

export default function Page() { return <Guide area={areas.operations} />; }
