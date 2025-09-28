#!/usr/bin/env python3
"""Development setup script for AI Browser Backend."""

import os
import sys
import subprocess
from pathlib import Path

def run_command(cmd, cwd=None):
    """Run a shell command and return success status."""
    try:
        result = subprocess.run(cmd, shell=True, cwd=cwd, check=True, capture_output=True, text=True)
        print(f"✅ {cmd}")
        if result.stdout:
            print(f"   Output: {result.stdout.strip()}")
        return True
    except subprocess.CalledProcessError as e:
        print(f"❌ {cmd}")
        print(f"   Error: {e.stderr.strip()}")
        return False

def main():
    """Main setup function."""
    print("🚀 AI Browser Backend - Development Setup")
    print("=" * 50)

    # Get the backend directory (parent of scripts)
    backend_dir = Path(__file__).parent.parent
    os.chdir(backend_dir)

    # Check Python version
    if sys.version_info < (3, 9):
        print("❌ Python 3.9+ required")
        sys.exit(1)

    print(f"✅ Python {sys.version_info.major}.{sys.version_info.minor} detected")

    # Install dependencies
    print("\n📦 Installing dependencies...")
    if not run_command("pip install -r requirements.txt"):
        print("Failed to install dependencies")
        sys.exit(1)

    # Check if .env exists
    if not os.path.exists(".env"):
        print("\n📝 Creating .env file...")
        if not run_command("cp .env.example .env"):
            print("Failed to create .env file")
            sys.exit(1)
        print("   Please edit .env file with your OpenAI API key")
    else:
        print("✅ .env file exists")

    # Test the setup
    print("\n🧪 Testing setup...")
    if run_command("python test_setup.py"):
        print("\n✅ Setup complete!")
        print("\n🚀 Start the server with: python run.py")
        print("📚 API docs will be at: http://localhost:8000/docs")
    else:
        print("❌ Setup test failed")
        sys.exit(1)

if __name__ == "__main__":
    main()