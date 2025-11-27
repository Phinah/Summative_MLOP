"""
Locust load testing file for ML Pipeline API

This file simulates multiple users making requests to the prediction endpoint.
It helps test the API's performance under load and measure latency/response times.

Usage:
    locust -f locustfile.py --host=http://localhost:8000
    
    Then open http://localhost:8089 in your browser to start the test.

Requirements:
    - A sample image file named 'sample_image.jpg' in the project root
    - Or modify SAMPLE_IMAGE_PATH to point to an existing image file
"""

from locust import HttpUser, task, between
import os
import logging

# Configure logging
logging.basicConfig(level=logging.INFO)
logger = logging.getLogger(__name__)

# Path to sample image for testing
# You can use any image from the test dataset
SAMPLE_IMAGE_PATH = "sample_image.jpg"

# Alternative: use an image from the test dataset if available
TEST_IMAGE_DIR = "data/test"
if os.path.exists(TEST_IMAGE_DIR):
    # Try to find any image in the test directory
    for root, dirs, files in os.walk(TEST_IMAGE_DIR):
        for file in files:
            if file.lower().endswith(('.jpeg', '.jpg', '.png')):
                SAMPLE_IMAGE_PATH = os.path.join(root, file)
                break
        if SAMPLE_IMAGE_PATH != "sample_image.jpg":
            break


class ModelUser(HttpUser):
    """
    Simulates a user making prediction requests to the API.
    
    Wait time between tasks is randomized between 1-5 seconds to simulate
    realistic user behavior.
    """
    wait_time = between(1, 5)

    def on_start(self):
        """Called when a simulated user starts"""
        # Check if sample image exists
        if not os.path.exists(SAMPLE_IMAGE_PATH):
            logger.warning(
                f"Sample image not found at {SAMPLE_IMAGE_PATH}. "
                "Please provide a sample image for load testing."
            )
        else:
            logger.info(f"Using sample image: {SAMPLE_IMAGE_PATH}")

    @task(3)
    def predict_image(self):
        """
        Main task: Send a prediction request with an image.
        Weight: 3 (this task will be executed 3 times more often than health check)
        """
        if not os.path.exists(SAMPLE_IMAGE_PATH):
            logger.error(f"Sample image not found: {SAMPLE_IMAGE_PATH}")
            return

        try:
            with open(SAMPLE_IMAGE_PATH, "rb") as f:
                files = {"file": (os.path.basename(SAMPLE_IMAGE_PATH), f, "image/jpeg")}
                with self.client.post(
                    "/predict",
                    files=files,
                    catch_response=True,
                    name="Predict Image"
                ) as response:
                    if response.status_code == 200:
                        response.success()
                        result = response.json()
                        logger.debug(f"Prediction successful: {result.get('predicted_class')}")
                    else:
                        response.failure(f"Unexpected status code: {response.status_code}")
        except Exception as e:
            logger.error(f"Error during prediction request: {str(e)}")
            response.failure(f"Request failed: {str(e)}")

    @task(1)
    def health_check(self):
        """
        Secondary task: Check API health.
        Weight: 1 (executed less frequently than predictions)
        """
        with self.client.get("/health", catch_response=True, name="Health Check") as response:
            if response.status_code == 200:
                response.success()
            else:
                response.failure(f"Health check failed: {response.status_code}")

    @task(1)
    def get_metrics(self):
        """
        Task: Retrieve model metrics.
        Weight: 1
        """
        with self.client.get("/metrics", catch_response=True, name="Get Metrics") as response:
            if response.status_code in [200, 404]:  # 404 is acceptable if no metrics yet
                response.success()
            else:
                response.failure(f"Unexpected status code: {response.status_code}")
