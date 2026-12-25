import { redirect } from "next/navigation";

// There is no Home page: the site opens on Work.
export default function Root() {
  redirect("/work");
}
