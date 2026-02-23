#!/usr/bin/env python3
"""
Simple script to check if the Python LLM service is running and accessible
"""
import requests
import json
import sys
from urllib.parse import urljoin

def check_python_service(base_url="http://172.19.145.168:8000"):
    """Check if the Python service is accessible"""
    
    # Test data similar to what the C# service sends
    test_payload = {
        "slice_name": "Test Slice",
        "application_type": "generic",
        "slice_type": "eMBB",
        "userPrompt": "Test connection",
        "additional_inputs": {
            "predictedUserCount": 100,
            "isolation": "medium",
            "scheduler": "proportional_fair"
        }
    }
    
    infer_url = urljoin(base_url, "/infer")
    
    try:
        print(f"Testing connection to: {infer_url}")
        
        # Test basic connectivity first
        print("1. Testing basic connectivity...")
        response = requests.get(base_url, timeout=10)
        print(f"   Base URL status: {response.status_code}")
        
        # Test the inference endpoint
        print("2. Testing inference endpoint...")
        response = requests.post(
            infer_url,
            json=test_payload,
            headers={"Content-Type": "application/json"},
            timeout=60  # 1 minute timeout for test
        )
        
        print(f"   Inference endpoint status: {response.status_code}")
        
        if response.status_code == 200:
            try:
                result = response.json()
                print("   ✓ Service is responding correctly")
                print(f"   Response preview: {json.dumps(result, indent=2)[:200]}...")
                return True
            except json.JSONDecodeError:
                print("   ✗ Service responded but returned invalid JSON")
                print(f"   Raw response: {response.text[:200]}...")
                return False
        else:
            print(f"   ✗ Service returned error status: {response.status_code}")
            print(f"   Error response: {response.text[:200]}...")
            return False
            
    except requests.exceptions.ConnectTimeout:
        print("   ✗ Connection timeout - service may not be running")
        return False
    except requests.exceptions.ConnectionError as e:
        print(f"   ✗ Connection error: {e}")
        return False
    except requests.exceptions.Timeout:
        print("   ✗ Request timeout - service is slow to respond")
        return False
    except Exception as e:
        print(f"   ✗ Unexpected error: {e}")
        return False

def main():
    """Main function"""
    if len(sys.argv) > 1:
        base_url = sys.argv[1]
    else:
        base_url = "http://172.19.145.168:8000"
    
    print("Python LLM Service Health Check")
    print("=" * 40)
    
    success = check_python_service(base_url)
    
    if success:
        print("\n✓ Service is healthy and accessible")
        sys.exit(0)
    else:
        print("\n✗ Service is not accessible or not working properly")
        print("\nTroubleshooting steps:")
        print("1. Check if the Python service is running")
        print("2. Verify the correct IP address and port")
        print("3. Check firewall settings")
        print("4. Ensure all Python dependencies are installed")
        sys.exit(1)

if __name__ == "__main__":
    main()
