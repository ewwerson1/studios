{
  "$schema": "https://openapi.vercel.sh/vercel.json",
  "rewrites": [
    {
      "source": "/api/:path*",
      "destination": "https://studio-s-api-7ndr.onrender.com/api/:path*"
    }
  ]
}
