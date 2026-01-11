#!/bin/bash

# Giravi Backend API Test Script
# Usage: ./scripts/test-api.sh [API_URL] [ID_TOKEN]

# Default values (update these after deployment)
DEFAULT_API_URL="https://us-central1-giravi-dev.cloudfunctions.net/api"
API_URL=${1:-$DEFAULT_API_URL}
ID_TOKEN=${2:-""}

echo "🧪 Giravi Backend API Test Suite"
echo "================================"
echo "API URL: $API_URL"
echo ""

# Colors for output
RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
NC='\033[0m' # No Color

# Test function
test_endpoint() {
    local name="$1"
    local method="$2"
    local endpoint="$3"
    local headers="$4"
    local data="$5"
    local expected_status="$6"
    
    echo -e "${YELLOW}Testing: $name${NC}"
    
    if [ -n "$data" ]; then
        response=$(curl -s -w "\n%{http_code}" -X "$method" "$API_URL$endpoint" $headers -d "$data")
    else
        response=$(curl -s -w "\n%{http_code}" -X "$method" "$API_URL$endpoint" $headers)
    fi
    
    # Split response and status code
    status_code=$(echo "$response" | tail -n1)
    body=$(echo "$response" | head -n -1)
    
    if [ "$status_code" = "$expected_status" ]; then
        echo -e "${GREEN}✅ PASS${NC} (Status: $status_code)"
        echo "$body" | jq . 2>/dev/null || echo "$body"
    else
        echo -e "${RED}❌ FAIL${NC} (Expected: $expected_status, Got: $status_code)"
        echo "$body" | jq . 2>/dev/null || echo "$body"
    fi
    echo ""
}

# Test 1: Health Check
test_endpoint "Health Check" "GET" "/health" "" "" "200"

# Test 2: API Info
test_endpoint "API Information" "GET" "/test" "" "" "200"

# Test 3: Protected endpoint without auth (should fail)
test_endpoint "Protected Endpoint (No Auth)" "GET" "/v1/customers" "" "" "401"

# Test 4: Invalid route
test_endpoint "Invalid Route" "GET" "/invalid" "" "" "404"

# If ID token is provided, test authenticated endpoints
if [ -n "$ID_TOKEN" ]; then
    echo -e "${GREEN}🔐 Testing Authenticated Endpoints${NC}"
    echo "Token: ${ID_TOKEN:0:20}..."
    echo ""
    
    AUTH_HEADER="-H 'Authorization: Bearer $ID_TOKEN' -H 'Content-Type: application/json'"
    
    # Test 5: Create Customer
    CUSTOMER_DATA='{
        "name": "Test Customer",
        "phone": "1234567890",
        "address": "123 Test Street",
        "email": "test@example.com"
    }'
    
    echo -e "${YELLOW}Testing: Create Customer${NC}"
    customer_response=$(curl -s -w "\n%{http_code}" -X POST "$API_URL/v1/customers" \
        -H "Authorization: Bearer $ID_TOKEN" \
        -H "Content-Type: application/json" \
        -d "$CUSTOMER_DATA")
    
    customer_status=$(echo "$customer_response" | tail -n1)
    customer_body=$(echo "$customer_response" | head -n -1)
    
    if [ "$customer_status" = "201" ]; then
        echo -e "${GREEN}✅ PASS${NC} (Status: $customer_status)"
        echo "$customer_body" | jq .
        
        # Extract customer ID for further tests
        CUSTOMER_ID=$(echo "$customer_body" | jq -r '.data.customer.id' 2>/dev/null)
        
        if [ "$CUSTOMER_ID" != "null" ] && [ -n "$CUSTOMER_ID" ]; then
            echo ""
            echo -e "${GREEN}Customer ID: $CUSTOMER_ID${NC}"
            
            # Test 6: Get Customer
            test_endpoint "Get Customer" "GET" "/v1/customers/$CUSTOMER_ID" "-H 'Authorization: Bearer $ID_TOKEN'" "" "200"
            
            # Test 7: List Customers
            test_endpoint "List Customers" "GET" "/v1/customers" "-H 'Authorization: Bearer $ID_TOKEN'" "" "200"
            
            # Test 8: Create Loan
            LOAN_DATA="{
                \"customerId\": \"$CUSTOMER_ID\",
                \"loanAmount\": 10000,
                \"interestRate\": 12,
                \"tenure\": 12,
                \"interestCalculationType\": \"reducing\",
                \"items\": [
                    {
                        \"name\": \"Gold Ring\",
                        \"description\": \"22k gold ring\",
                        \"loanAmount\": 10000
                    }
                ]
            }"
            
            echo -e "${YELLOW}Testing: Create Loan${NC}"
            loan_response=$(curl -s -w "\n%{http_code}" -X POST "$API_URL/v1/loans" \
                -H "Authorization: Bearer $ID_TOKEN" \
                -H "Content-Type: application/json" \
                -d "$LOAN_DATA")
            
            loan_status=$(echo "$loan_response" | tail -n1)
            loan_body=$(echo "$loan_response" | head -n -1)
            
            if [ "$loan_status" = "201" ]; then
                echo -e "${GREEN}✅ PASS${NC} (Status: $loan_status)"
                echo "$loan_body" | jq .
                
                # Extract loan ID for transaction test
                LOAN_ID=$(echo "$loan_body" | jq -r '.data.loan.id' 2>/dev/null)
                
                if [ "$LOAN_ID" != "null" ] && [ -n "$LOAN_ID" ]; then
                    echo ""
                    echo -e "${GREEN}Loan ID: $LOAN_ID${NC}"
                    
                    # Test 9: Get Loan
                    test_endpoint "Get Loan" "GET" "/v1/loans/$LOAN_ID" "-H 'Authorization: Bearer $ID_TOKEN'" "" "200"
                    
                    # Test 10: Add Transaction
                    TRANSACTION_DATA='{
                        "type": "payment",
                        "amount": 1000,
                        "paymentMethod": "cash",
                        "note": "Test payment"
                    }'
                    
                    test_endpoint "Add Transaction" "POST" "/v1/loans/$LOAN_ID/transactions" "-H 'Authorization: Bearer $ID_TOKEN' -H 'Content-Type: application/json'" "$TRANSACTION_DATA" "201"
                    
                    # Test 11: Get Loan Details with Interest
                    test_endpoint "Get Loan Details" "GET" "/v1/loans/$LOAN_ID/details" "-H 'Authorization: Bearer $ID_TOKEN'" "" "200"
                    
                    # Test 12: Get Payment Schedule
                    test_endpoint "Get Payment Schedule" "GET" "/v1/loans/$LOAN_ID/schedule" "-H 'Authorization: Bearer $ID_TOKEN'" "" "200"
                fi
            else
                echo -e "${RED}❌ FAIL${NC} (Expected: 201, Got: $loan_status)"
                echo "$loan_body" | jq . 2>/dev/null || echo "$loan_body"
            fi
        fi
    else
        echo -e "${RED}❌ FAIL${NC} (Expected: 201, Got: $customer_status)"
        echo "$customer_body" | jq . 2>/dev/null || echo "$customer_body"
    fi
    
    echo ""
    
    # Test 13: Interest Calculation Utility
    INTEREST_DATA='{
        "principal": 10000,
        "interestRate": 12,
        "tenure": 12,
        "calculationType": "reducing"
    }'
    
    test_endpoint "Calculate Interest" "POST" "/v1/loans/calculate-interest" "-H 'Authorization: Bearer $ID_TOKEN' -H 'Content-Type: application/json'" "$INTEREST_DATA" "200"
    
else
    echo -e "${YELLOW}⚠️  No ID token provided. Skipping authenticated endpoint tests.${NC}"
    echo ""
    echo "To test authenticated endpoints:"
    echo "1. Create a user in Firebase Console → Authentication"
    echo "2. Get an ID token using Firebase Auth"
    echo "3. Run: ./scripts/test-api.sh [API_URL] [ID_TOKEN]"
fi

echo ""
echo -e "${GREEN}🎉 Test Suite Complete!${NC}"
echo ""
echo "📊 Summary:"
echo "- Unprotected endpoints: Health, Info, 404 handling"
echo "- Authentication: Token validation"
if [ -n "$ID_TOKEN" ]; then
    echo "- Customer Management: Create, Read, List"
    echo "- Loan Management: Create, Read, Details, Schedule"
    echo "- Transaction Management: Add transactions"
    echo "- Interest Calculation: Utility functions"
fi
echo ""
echo "📖 For detailed API documentation, see:"
echo "- EXAMPLE_REQUESTS.md"
echo "- DEPLOY_AND_TEST.md"