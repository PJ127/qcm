// Talks to the development server in JSON.
export async function request(url, method = "GET", content = undefined) {
  const response = await fetch(
    url,
    method === "GET"
      ? undefined
      : {
          method,
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(content),
        }
  );
  const body = await response.json();
  if (!response.ok) {
    throw Object.assign(new Error(body.error), { status: response.status });
  }
  return body;
}
