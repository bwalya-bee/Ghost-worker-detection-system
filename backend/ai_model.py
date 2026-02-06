"""
Ghost Worker Detection AI Model
Uses Isolation Forest for anomaly detection and Ghost Index calculation
"""

import numpy as np
import pandas as pd
from sklearn.ensemble import IsolationForest
from sklearn.preprocessing import StandardScaler
from datetime import datetime, timedelta
from typing import List, Dict, Tuple, Optional
import json

class GhostDetectionModel:
    """
    AI Model for detecting Ghost Workers using Isolation Forest algorithm
    """
    
    def __init__(self, 
                 weight_biometric: float = 0.5,
                 weight_activity: float = 0.3,
                 weight_geolocation: float = 0.2,
                 contamination: float = 0.1):
        """
        Initialize the Ghost Detection Model
        
        Args:
            weight_biometric: Weight for biometric gap (default 0.5)
            weight_activity: Weight for activity gap (default 0.3)
            weight_geolocation: Weight for geolocation gap (default 0.2)
            contamination: Expected proportion of anomalies (default 0.1 = 10%)
        """
        self.weight_biometric = weight_biometric
        self.weight_activity = weight_activity
        self.weight_geolocation = weight_geolocation
        self.contamination = contamination
        
        self.model = IsolationForest(
            n_estimators=100,
            contamination=contamination,
            random_state=42,
            max_samples='auto'
        )
        self.scaler = StandardScaler()
        self.is_trained = False
        
    def calculate_gaps(self, employee_data: Dict) -> Dict[str, float]:
        """
        Calculate gap scores for each data source
        
        Args:
            employee_data: Dictionary containing employee metrics
            
        Returns:
            Dictionary with gap_B, gap_L, gap_G scores (0.0 to 1.0)
        """
        # Biometric Gap: Days since last biometric ping / 30 (normalized)
        last_biometric = employee_data.get('last_biometric_date')
        if last_biometric:
            if isinstance(last_biometric, str):
                last_biometric = datetime.fromisoformat(last_biometric.replace('Z', '+00:00'))
            days_since_biometric = (datetime.utcnow() - last_biometric).days
        else:
            days_since_biometric = 30  # Max if no data
        
        gap_B = min(days_since_biometric / 30.0, 1.0)  # Cap at 1.0 (30 days)
        
        # Activity Gap: Inverse of activity volume (normalized)
        activity_count = employee_data.get('activity_count_7d', 0)
        expected_activity = employee_data.get('expected_daily_activity', 10) * 7
        if expected_activity > 0:
            activity_ratio = activity_count / expected_activity
            gap_L = max(0.0, 1.0 - activity_ratio)  # Higher gap = lower activity
        else:
            gap_L = 1.0
        
        # Geolocation Gap: Days since last valid geolocation / 30
        last_geolocation = employee_data.get('last_geolocation_date')
        if last_geolocation:
            if isinstance(last_geolocation, str):
                last_geolocation = datetime.fromisoformat(last_geolocation.replace('Z', '+00:00'))
            days_since_geo = (datetime.utcnow() - last_geolocation).days
        else:
            days_since_geo = 30
        
        # Also consider geofence violations
        geofence_violations = employee_data.get('geofence_violations_7d', 0)
        geo_violation_score = min(geofence_violations / 5.0, 1.0)  # Cap at 5 violations
        
        gap_G = max(min(days_since_geo / 30.0, 1.0), geo_violation_score)
        
        return {
            'gap_B': gap_B,
            'gap_L': gap_L,
            'gap_G': gap_G,
            'days_since_biometric': days_since_biometric,
            'activity_count_7d': activity_count,
            'days_since_geolocation': days_since_geo,
            'geofence_violations_7d': geofence_violations
        }
    
    def calculate_ghost_index(self, gaps: Dict[str, float]) -> float:
        """
        Calculate Ghost Index using weighted formula
        
        GI = (w1 * Gap_B) + (w2 * Gap_L) + (w3 * Gap_G)
        
        Args:
            gaps: Dictionary with gap_B, gap_L, gap_G values
            
        Returns:
            Ghost Index value (0.0 to 1.0)
        """
        gi = (
            self.weight_biometric * gaps['gap_B'] +
            self.weight_activity * gaps['gap_L'] +
            self.weight_geolocation * gaps['gap_G']
        )
        return round(min(max(gi, 0.0), 1.0), 3)
    
    def get_status(self, ghost_index: float, 
                   threshold_healthy: float = 0.4,
                   threshold_potential: float = 0.7) -> str:
        """
        Determine ghost status based on Ghost Index
        
        Args:
            ghost_index: Calculated Ghost Index
            threshold_healthy: Threshold for healthy status (default 0.4)
            threshold_potential: Threshold for potential ghost (default 0.7)
            
        Returns:
            Status string: 'healthy', 'potential_ghost', or 'flagged_ghost'
        """
        if ghost_index < threshold_healthy:
            return 'healthy'
        elif ghost_index < threshold_potential:
            return 'potential_ghost'
        else:
            return 'flagged_ghost'
    
    def prepare_features(self, employees_data: List[Dict]) -> np.ndarray:
        """
        Prepare feature matrix for Isolation Forest training
        
        Args:
            employees_data: List of employee data dictionaries
            
        Returns:
            Feature matrix (n_samples, n_features)
        """
        features = []
        for emp in employees_data:
            gaps = self.calculate_gaps(emp)
            feature_vector = [
                gaps['gap_B'],
                gaps['gap_L'],
                gaps['gap_G'],
                emp.get('payroll_status', 1),  # 1 = active, 0 = inactive
                emp.get('salary', 50000) / 100000,  # Normalized salary
            ]
            features.append(feature_vector)
        
        return np.array(features)
    
    def train(self, employees_data: List[Dict]) -> None:
        """
        Train the Isolation Forest model on employee data
        
        Args:
            employees_data: List of employee data dictionaries
        """
        if len(employees_data) < 10:
            # Not enough data for meaningful training
            self.is_trained = False
            return
        
        features = self.prepare_features(employees_data)
        scaled_features = self.scaler.fit_transform(features)
        
        self.model.fit(scaled_features)
        self.is_trained = True
    
    def predict_anomaly(self, employee_data: Dict) -> Tuple[bool, float]:
        """
        Predict if an employee is an anomaly (ghost worker)
        
        Args:
            employee_data: Employee data dictionary
            
        Returns:
            Tuple of (is_anomaly, anomaly_score)
        """
        if not self.is_trained:
            return False, 0.0
        
        features = self.prepare_features([employee_data])
        scaled_features = self.scaler.transform(features)
        
        prediction = self.model.predict(scaled_features)[0]
        score = self.model.score_samples(scaled_features)[0]
        
        # Isolation Forest: -1 = anomaly, 1 = normal
        is_anomaly = prediction == -1
        
        # Convert score to 0-1 scale (lower score = more anomalous)
        normalized_score = 1.0 - (score + 0.5)  # Approximate normalization
        
        return is_anomaly, max(0.0, min(1.0, normalized_score))
    
    def evaluate_employee(self, employee_data: Dict) -> Dict:
        """
        Complete evaluation of an employee for ghost worker detection
        
        Args:
            employee_data: Employee data dictionary
            
        Returns:
            Dictionary with complete evaluation results
        """
        # Calculate gaps
        gaps = self.calculate_gaps(employee_data)
        
        # Calculate Ghost Index
        ghost_index = self.calculate_ghost_index(gaps)
        
        # Get status
        status = self.get_status(ghost_index)
        
        # Get anomaly detection result
        is_anomaly, anomaly_score = self.predict_anomaly(employee_data)
        
        # Calculate confidence score (based on data completeness)
        data_completeness = self._calculate_data_completeness(employee_data)
        confidence_score = round(data_completeness * 100, 1)
        
        # Generate evidence breakdown
        evidence = self._generate_evidence(gaps, employee_data)
        
        return {
            'employee_id': employee_data.get('employee_id'),
            'ghost_index': ghost_index,
            'ghost_status': status,
            'confidence_score': confidence_score,
            'is_anomaly': is_anomaly,
            'anomaly_score': round(anomaly_score, 3),
            'gaps': gaps,
            'evidence': evidence,
            'evaluated_at': datetime.utcnow().isoformat()
        }
    
    def _calculate_data_completeness(self, employee_data: Dict) -> float:
        """Calculate how complete the employee data is"""
        required_fields = [
            'last_biometric_date',
            'activity_count_7d',
            'last_geolocation_date',
            'payroll_status'
        ]
        
        present_count = sum(1 for field in required_fields if employee_data.get(field) is not None)
        return present_count / len(required_fields)
    
    def _generate_evidence(self, gaps: Dict, employee_data: Dict) -> List[Dict]:
        """Generate human-readable evidence breakdown"""
        evidence = []
        
        # Biometric evidence
        if gaps['days_since_biometric'] >= 3:
            evidence.append({
                'type': 'biometric',
                'severity': 'high' if gaps['days_since_biometric'] >= 7 else 'medium',
                'message': f"Missing biometrics for {gaps['days_since_biometric']} days",
                'detail': f"Last biometric ping was {gaps['days_since_biometric']} days ago"
            })
        
        # Activity evidence
        if gaps['gap_L'] > 0.5:
            expected = employee_data.get('expected_daily_activity', 10) * 7
            actual = gaps['activity_count_7d']
            evidence.append({
                'type': 'activity',
                'severity': 'high' if gaps['gap_L'] > 0.8 else 'medium',
                'message': f"Low activity: {actual} events in 7 days (expected ~{expected})",
                'detail': f"Activity volume is {gaps['gap_L']*100:.0f}% below expected"
            })
        
        # Geolocation evidence
        if gaps['days_since_geolocation'] >= 3:
            evidence.append({
                'type': 'geolocation',
                'severity': 'high' if gaps['days_since_geolocation'] >= 7 else 'medium',
                'message': f"No geolocation data for {gaps['days_since_geolocation']} days",
                'detail': f"Last location ping was {gaps['days_since_geolocation']} days ago"
            })
        
        if gaps['geofence_violations_7d'] > 0:
            evidence.append({
                'type': 'geofence',
                'severity': 'medium',
                'message': f"{gaps['geofence_violations_7d']} geofence violations in 7 days",
                'detail': "Employee was detected outside authorized work areas"
            })
        
        return evidence
    
    def batch_evaluate(self, employees_data: List[Dict]) -> List[Dict]:
        """
        Evaluate multiple employees
        
        Args:
            employees_data: List of employee data dictionaries
            
        Returns:
            List of evaluation results
        """
        # Train model on batch
        self.train(employees_data)
        
        results = []
        for emp_data in employees_data:
            result = self.evaluate_employee(emp_data)
            results.append(result)
        
        return results
    
    def update_weights(self, 
                       weight_biometric: Optional[float] = None,
                       weight_activity: Optional[float] = None,
                       weight_geolocation: Optional[float] = None):
        """Update AI model weights"""
        if weight_biometric is not None:
            self.weight_biometric = weight_biometric
        if weight_activity is not None:
            self.weight_activity = weight_activity
        if weight_geolocation is not None:
            self.weight_geolocation = weight_geolocation
        
        # Normalize weights to sum to 1
        total = self.weight_biometric + self.weight_activity + self.weight_geolocation
        if total > 0:
            self.weight_biometric /= total
            self.weight_activity /= total
            self.weight_geolocation /= total


# Singleton instance for the application
_ghost_model = None

def get_ghost_model() -> GhostDetectionModel:
    """Get or create the singleton Ghost Detection Model instance"""
    global _ghost_model
    if _ghost_model is None:
        _ghost_model = GhostDetectionModel()
    return _ghost_model

def reset_model():
    """Reset the model (useful for testing)"""
    global _ghost_model
    _ghost_model = None
