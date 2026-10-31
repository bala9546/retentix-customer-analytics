#!/usr/bin/env python3
"""
RETENTIX AI™ - Production Web Server
Lead Architect: M Bala Siva Sai
Specialization: Business Analytics, Gen AI & Agentic AI
"""

import http.server
import socketserver
import os
import sys

PORT = int(os.environ.get("PORT", 8000))

class Handler(http.server.SimpleHTTPRequestHandler):
    def end_headers(self):
        # Enable caching headers and CORS
        self.send_header("Access-Control-Allow-Origin", "*")
        self.send_header("Cache-Control", "no-cache, must-revalidate")
        super().end_headers()

def main():
    os.chdir(os.path.dirname(os.path.abspath(__file__)))
    with socketserver.TCPServer(("", PORT), Handler) as httpd:
        print("=" * 60)
        print("  RETENTIX AI™ - Decision Intelligence & Agentic AI Platform")
        print("  Architect: M Bala Siva Sai")
        print(f"  Server online at: http://localhost:{PORT}")
        print("=" * 60)
        try:
            httpd.serve_forever()
        except KeyboardInterrupt:
            print("\nShutting down server gracefully.")
            sys.exit(0)

if __name__ == "__main__":
    main()
