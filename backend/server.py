from fastapi import FastAPI, APIRouter, HTTPException, Depends, status
from fastapi.security import HTTPBearer, HTTPAuthorizationCredentials
from dotenv import load_dotenv
from starlette.middleware.cors import CORSMiddleware
from motor.motor_asyncio import AsyncIOMotorClient
import os
import logging
from pathlib import Path
from pydantic import BaseModel, Field
from typing import List, Optional
import uuid
from datetime import datetime, timedelta
import hashlib
import jwt
import random

ROOT_DIR = Path(__file__).parent
load_dotenv(ROOT_DIR / '.env')

# MongoDB connection
mongo_url = os.environ['MONGO_URL']
client = AsyncIOMotorClient(mongo_url)
db = client[os.environ.get('DB_NAME', 'iovoi_db')]

# JWT Configuration
SECRET_KEY = os.environ.get('SECRET_KEY', 'iovoi-secret-key-chihuahua-2024')
ALGORITHM = "HS256"
ACCESS_TOKEN_EXPIRE_MINUTES = 60 * 24 * 7  # 7 days

# Create the main app
app = FastAPI(title="Iovoi API", description="Super App para Chihuahua")

# Create router with /api prefix
api_router = APIRouter(prefix="/api")

# Security
security = HTTPBearer()

# ==================== MODELS ====================

class UserRole:
    CUSTOMER = "customer"
    DELIVERY = "delivery"
    DRIVER = "driver"
    BUSINESS = "business"
    ADMIN = "admin"

class OrderStatus:
    PENDING = "pending"
    CONFIRMED = "confirmed"
    PREPARING = "preparing"
    READY = "ready"
    PICKED_UP = "picked_up"
    ON_THE_WAY = "on_the_way"
    DELIVERED = "delivered"
    CANCELLED = "cancelled"

class TripStatus:
    SEARCHING = "searching"
    DRIVER_ASSIGNED = "driver_assigned"
    DRIVER_ARRIVING = "driver_arriving"
    IN_PROGRESS = "in_progress"
    COMPLETED = "completed"
    CANCELLED = "cancelled"

# User Models
class UserCreate(BaseModel):
    email: str
    password: str
    name: str
    phone: str
    role: str = UserRole.CUSTOMER

class UserLogin(BaseModel):
    email: str
    password: str

class UserResponse(BaseModel):
    id: str
    email: str
    name: str
    phone: str
    role: str
    wallet_balance: float = 0.0
    profile_image: Optional[str] = None
    is_active: bool = True
    is_verified: bool = False
    created_at: datetime
    rating: float = 5.0
    total_trips: int = 0
    total_deliveries: int = 0

class UserUpdate(BaseModel):
    name: Optional[str] = None
    phone: Optional[str] = None
    profile_image: Optional[str] = None

# Business/Restaurant Models
class BusinessCreate(BaseModel):
    name: str
    description: str
    category: str  # restaurant, pharmacy, store, etc.
    address: str
    phone: str
    image: Optional[str] = None
    latitude: float = 28.6353
    longitude: float = -106.0889

class BusinessResponse(BaseModel):
    id: str
    owner_id: str
    name: str
    description: str
    category: str
    address: str
    phone: str
    image: Optional[str] = None
    latitude: float
    longitude: float
    rating: float = 5.0
    is_active: bool = True
    is_open: bool = True
    created_at: datetime

# Product Models
class ProductCreate(BaseModel):
    business_id: str
    name: str
    description: str
    price: float
    category: str
    image: Optional[str] = None
    is_available: bool = True

class ProductResponse(BaseModel):
    id: str
    business_id: str
    name: str
    description: str
    price: float
    category: str
    image: Optional[str] = None
    is_available: bool = True
    created_at: datetime

# Order Models
class OrderItem(BaseModel):
    product_id: str
    product_name: str
    quantity: int
    price: float

class OrderCreate(BaseModel):
    business_id: str
    items: List[OrderItem]
    delivery_address: str
    delivery_latitude: float = 28.6353
    delivery_longitude: float = -106.0889
    notes: Optional[str] = None

class OrderResponse(BaseModel):
    id: str
    customer_id: str
    business_id: str
    business_name: str
    delivery_person_id: Optional[str] = None
    delivery_person_name: Optional[str] = None
    items: List[OrderItem]
    subtotal: float
    delivery_fee: float
    total: float
    status: str
    delivery_address: str
    delivery_latitude: float
    delivery_longitude: float
    notes: Optional[str] = None
    created_at: datetime
    estimated_delivery: Optional[datetime] = None

# Trip Models
class TripCreate(BaseModel):
    pickup_address: str
    pickup_latitude: float = 28.6353
    pickup_longitude: float = -106.0889
    destination_address: str
    destination_latitude: float = 28.6500
    destination_longitude: float = -106.1000

class TripResponse(BaseModel):
    id: str
    customer_id: str
    driver_id: Optional[str] = None
    driver_name: Optional[str] = None
    driver_phone: Optional[str] = None
    vehicle_info: Optional[str] = None
    pickup_address: str
    pickup_latitude: float
    pickup_longitude: float
    destination_address: str
    destination_latitude: float
    destination_longitude: float
    distance_km: float
    estimated_price: float
    final_price: Optional[float] = None
    status: str
    created_at: datetime
    started_at: Optional[datetime] = None
    completed_at: Optional[datetime] = None
    rating: Optional[float] = None

# Wallet/Transaction Models
class TransactionType:
    DEPOSIT = "deposit"
    WITHDRAWAL = "withdrawal"
    TRANSFER_SENT = "transfer_sent"
    TRANSFER_RECEIVED = "transfer_received"
    PAYMENT = "payment"
    EARNING = "earning"

class TransferCreate(BaseModel):
    recipient_email: str
    amount: float
    note: Optional[str] = None

class TransactionResponse(BaseModel):
    id: str
    user_id: str
    type: str
    amount: float
    balance_after: float
    description: str
    related_user_id: Optional[str] = None
    related_user_name: Optional[str] = None
    created_at: datetime

class DepositCreate(BaseModel):
    amount: float

# ==================== HELPER FUNCTIONS ====================

def hash_password(password: str) -> str:
    return hashlib.sha256(password.encode()).hexdigest()

def create_access_token(data: dict, expires_delta: Optional[timedelta] = None):
    to_encode = data.copy()
    expire = datetime.utcnow() + (expires_delta or timedelta(minutes=ACCESS_TOKEN_EXPIRE_MINUTES))
    to_encode.update({"exp": expire})
    return jwt.encode(to_encode, SECRET_KEY, algorithm=ALGORITHM)

async def get_current_user(credentials: HTTPAuthorizationCredentials = Depends(security)):
    try:
        payload = jwt.decode(credentials.credentials, SECRET_KEY, algorithms=[ALGORITHM])
        user_id = payload.get("sub")
        if user_id is None:
            raise HTTPException(status_code=401, detail="Token inválido")
        user = await db.users.find_one({"id": user_id})
        if user is None:
            raise HTTPException(status_code=401, detail="Usuario no encontrado")
        return user
    except jwt.ExpiredSignatureError:
        raise HTTPException(status_code=401, detail="Token expirado")
    except jwt.JWTError:
        raise HTTPException(status_code=401, detail="Token inválido")

def calculate_distance(lat1: float, lon1: float, lat2: float, lon2: float) -> float:
    """Calculate approximate distance in km"""
    from math import radians, cos, sin, sqrt, atan2
    R = 6371  # Earth's radius in km
    lat1, lon1, lat2, lon2 = map(radians, [lat1, lon1, lat2, lon2])
    dlat = lat2 - lat1
    dlon = lon2 - lon1
    a = sin(dlat/2)**2 + cos(lat1) * cos(lat2) * sin(dlon/2)**2
    c = 2 * atan2(sqrt(a), sqrt(1-a))
    return R * c

# ==================== AUTH ENDPOINTS ====================

@api_router.post("/auth/register", response_model=dict)
async def register(user: UserCreate):
    # Check if user exists
    existing = await db.users.find_one({"email": user.email})
    if existing:
        raise HTTPException(status_code=400, detail="El email ya está registrado")
    
    user_dict = {
        "id": str(uuid.uuid4()),
        "email": user.email,
        "password": hash_password(user.password),
        "name": user.name,
        "phone": user.phone,
        "role": user.role,
        "wallet_balance": 0.0,
        "profile_image": None,
        "is_active": True,
        "is_verified": False,
        "rating": 5.0,
        "total_trips": 0,
        "total_deliveries": 0,
        "vehicle_info": None,
        "created_at": datetime.utcnow()
    }
    
    await db.users.insert_one(user_dict)
    
    token = create_access_token({"sub": user_dict["id"]})
    
    return {
        "access_token": token,
        "token_type": "bearer",
        "user": UserResponse(**user_dict).dict()
    }

@api_router.post("/auth/login", response_model=dict)
async def login(credentials: UserLogin):
    user = await db.users.find_one({
        "email": credentials.email,
        "password": hash_password(credentials.password)
    })
    
    if not user:
        raise HTTPException(status_code=401, detail="Credenciales incorrectas")
    
    if not user.get("is_active", True):
        raise HTTPException(status_code=401, detail="Cuenta desactivada")
    
    token = create_access_token({"sub": user["id"]})
    
    return {
        "access_token": token,
        "token_type": "bearer",
        "user": UserResponse(**user).dict()
    }

@api_router.get("/auth/me", response_model=UserResponse)
async def get_me(current_user: dict = Depends(get_current_user)):
    return UserResponse(**current_user)

@api_router.put("/auth/me", response_model=UserResponse)
async def update_me(update: UserUpdate, current_user: dict = Depends(get_current_user)):
    update_dict = {k: v for k, v in update.dict().items() if v is not None}
    if update_dict:
        await db.users.update_one({"id": current_user["id"]}, {"$set": update_dict})
        current_user.update(update_dict)
    return UserResponse(**current_user)

# ==================== BUSINESS ENDPOINTS ====================

@api_router.post("/businesses", response_model=BusinessResponse)
async def create_business(business: BusinessCreate, current_user: dict = Depends(get_current_user)):
    if current_user["role"] not in [UserRole.BUSINESS, UserRole.ADMIN]:
        raise HTTPException(status_code=403, detail="Solo comercios pueden crear negocios")
    
    business_dict = {
        "id": str(uuid.uuid4()),
        "owner_id": current_user["id"],
        **business.dict(),
        "rating": 5.0,
        "is_active": True,
        "is_open": True,
        "created_at": datetime.utcnow()
    }
    
    await db.businesses.insert_one(business_dict)
    return BusinessResponse(**business_dict)

@api_router.get("/businesses", response_model=List[BusinessResponse])
async def get_businesses(category: Optional[str] = None, search: Optional[str] = None):
    query = {"is_active": True}
    if category:
        query["category"] = category
    if search:
        query["name"] = {"$regex": search, "$options": "i"}
    
    businesses = await db.businesses.find(query).to_list(100)
    return [BusinessResponse(**b) for b in businesses]

@api_router.get("/businesses/{business_id}", response_model=BusinessResponse)
async def get_business(business_id: str):
    business = await db.businesses.find_one({"id": business_id})
    if not business:
        raise HTTPException(status_code=404, detail="Negocio no encontrado")
    return BusinessResponse(**business)

@api_router.get("/businesses/{business_id}/products", response_model=List[ProductResponse])
async def get_business_products(business_id: str):
    products = await db.products.find({"business_id": business_id, "is_available": True}).to_list(100)
    return [ProductResponse(**p) for p in products]

# ==================== PRODUCT ENDPOINTS ====================

@api_router.post("/products", response_model=ProductResponse)
async def create_product(product: ProductCreate, current_user: dict = Depends(get_current_user)):
    # Verify business ownership
    business = await db.businesses.find_one({"id": product.business_id})
    if not business:
        raise HTTPException(status_code=404, detail="Negocio no encontrado")
    if business["owner_id"] != current_user["id"] and current_user["role"] != UserRole.ADMIN:
        raise HTTPException(status_code=403, detail="No tienes permiso para este negocio")
    
    product_dict = {
        "id": str(uuid.uuid4()),
        **product.dict(),
        "created_at": datetime.utcnow()
    }
    
    await db.products.insert_one(product_dict)
    return ProductResponse(**product_dict)

@api_router.get("/products", response_model=List[ProductResponse])
async def get_products(category: Optional[str] = None):
    query = {"is_available": True}
    if category:
        query["category"] = category
    products = await db.products.find(query).to_list(100)
    return [ProductResponse(**p) for p in products]

# ==================== ORDER ENDPOINTS ====================

@api_router.post("/orders", response_model=OrderResponse)
async def create_order(order: OrderCreate, current_user: dict = Depends(get_current_user)):
    # Get business info
    business = await db.businesses.find_one({"id": order.business_id})
    if not business:
        raise HTTPException(status_code=404, detail="Negocio no encontrado")
    
    # Calculate totals
    subtotal = sum(item.price * item.quantity for item in order.items)
    delivery_fee = 25.0  # Fixed delivery fee for now
    total = subtotal + delivery_fee
    
    # Check wallet balance
    if current_user["wallet_balance"] < total:
        raise HTTPException(status_code=400, detail="Saldo insuficiente en tu monedero")
    
    order_dict = {
        "id": str(uuid.uuid4()),
        "customer_id": current_user["id"],
        "business_id": order.business_id,
        "business_name": business["name"],
        "delivery_person_id": None,
        "delivery_person_name": None,
        "items": [item.dict() for item in order.items],
        "subtotal": subtotal,
        "delivery_fee": delivery_fee,
        "total": total,
        "status": OrderStatus.PENDING,
        "delivery_address": order.delivery_address,
        "delivery_latitude": order.delivery_latitude,
        "delivery_longitude": order.delivery_longitude,
        "notes": order.notes,
        "created_at": datetime.utcnow(),
        "estimated_delivery": datetime.utcnow() + timedelta(minutes=45)
    }
    
    # Deduct from wallet
    await db.users.update_one(
        {"id": current_user["id"]},
        {"$inc": {"wallet_balance": -total}}
    )
    
    # Create transaction
    await db.transactions.insert_one({
        "id": str(uuid.uuid4()),
        "user_id": current_user["id"],
        "type": TransactionType.PAYMENT,
        "amount": -total,
        "balance_after": current_user["wallet_balance"] - total,
        "description": f"Pedido en {business['name']}",
        "created_at": datetime.utcnow()
    })
    
    await db.orders.insert_one(order_dict)
    
    # Auto-assign delivery person (bot)
    await assign_delivery_person(order_dict["id"])
    
    # Refresh order
    order_dict = await db.orders.find_one({"id": order_dict["id"]})
    
    return OrderResponse(**order_dict)

async def assign_delivery_person(order_id: str):
    """Auto-assign an available delivery person"""
    delivery_person = await db.users.find_one({
        "role": UserRole.DELIVERY,
        "is_active": True
    })
    
    if delivery_person:
        await db.orders.update_one(
            {"id": order_id},
            {
                "$set": {
                    "delivery_person_id": delivery_person["id"],
                    "delivery_person_name": delivery_person["name"],
                    "status": OrderStatus.CONFIRMED
                }
            }
        )

@api_router.get("/orders", response_model=List[OrderResponse])
async def get_orders(current_user: dict = Depends(get_current_user)):
    if current_user["role"] == UserRole.ADMIN:
        orders = await db.orders.find().sort("created_at", -1).to_list(100)
    elif current_user["role"] == UserRole.DELIVERY:
        orders = await db.orders.find({"delivery_person_id": current_user["id"]}).sort("created_at", -1).to_list(100)
    elif current_user["role"] == UserRole.BUSINESS:
        # Get businesses owned by user
        businesses = await db.businesses.find({"owner_id": current_user["id"]}).to_list(100)
        business_ids = [b["id"] for b in businesses]
        orders = await db.orders.find({"business_id": {"$in": business_ids}}).sort("created_at", -1).to_list(100)
    else:
        orders = await db.orders.find({"customer_id": current_user["id"]}).sort("created_at", -1).to_list(100)
    
    return [OrderResponse(**o) for o in orders]

@api_router.get("/orders/{order_id}", response_model=OrderResponse)
async def get_order(order_id: str, current_user: dict = Depends(get_current_user)):
    order = await db.orders.find_one({"id": order_id})
    if not order:
        raise HTTPException(status_code=404, detail="Pedido no encontrado")
    return OrderResponse(**order)

@api_router.put("/orders/{order_id}/status")
async def update_order_status(order_id: str, status: str, current_user: dict = Depends(get_current_user)):
    order = await db.orders.find_one({"id": order_id})
    if not order:
        raise HTTPException(status_code=404, detail="Pedido no encontrado")
    
    # Verify permission
    if current_user["role"] not in [UserRole.ADMIN, UserRole.DELIVERY, UserRole.BUSINESS]:
        raise HTTPException(status_code=403, detail="No tienes permiso")
    
    await db.orders.update_one({"id": order_id}, {"$set": {"status": status}})
    
    # If delivered, pay delivery person
    if status == OrderStatus.DELIVERED and order.get("delivery_person_id"):
        delivery_fee = order["delivery_fee"]
        await db.users.update_one(
            {"id": order["delivery_person_id"]},
            {"$inc": {"wallet_balance": delivery_fee, "total_deliveries": 1}}
        )
        await db.transactions.insert_one({
            "id": str(uuid.uuid4()),
            "user_id": order["delivery_person_id"],
            "type": TransactionType.EARNING,
            "amount": delivery_fee,
            "balance_after": 0,  # Will be updated
            "description": f"Entrega completada - Pedido #{order_id[:8]}",
            "created_at": datetime.utcnow()
        })
    
    return {"message": "Estado actualizado"}

# ==================== TRIP ENDPOINTS ====================

@api_router.post("/trips", response_model=TripResponse)
async def create_trip(trip: TripCreate, current_user: dict = Depends(get_current_user)):
    # Calculate distance and price
    distance = calculate_distance(
        trip.pickup_latitude, trip.pickup_longitude,
        trip.destination_latitude, trip.destination_longitude
    )
    
    # Pricing: Base $25 + $8 per km
    estimated_price = 25 + (distance * 8)
    estimated_price = round(estimated_price, 2)
    
    # Check wallet balance
    if current_user["wallet_balance"] < estimated_price:
        raise HTTPException(status_code=400, detail="Saldo insuficiente en tu monedero")
    
    trip_dict = {
        "id": str(uuid.uuid4()),
        "customer_id": current_user["id"],
        "driver_id": None,
        "driver_name": None,
        "driver_phone": None,
        "vehicle_info": None,
        "pickup_address": trip.pickup_address,
        "pickup_latitude": trip.pickup_latitude,
        "pickup_longitude": trip.pickup_longitude,
        "destination_address": trip.destination_address,
        "destination_latitude": trip.destination_latitude,
        "destination_longitude": trip.destination_longitude,
        "distance_km": round(distance, 2),
        "estimated_price": estimated_price,
        "final_price": None,
        "status": TripStatus.SEARCHING,
        "created_at": datetime.utcnow(),
        "started_at": None,
        "completed_at": None,
        "rating": None
    }
    
    await db.trips.insert_one(trip_dict)
    
    # Auto-assign driver (bot)
    await assign_driver(trip_dict["id"])
    
    # Refresh trip
    trip_dict = await db.trips.find_one({"id": trip_dict["id"]})
    
    return TripResponse(**trip_dict)

async def assign_driver(trip_id: str):
    """Auto-assign an available driver"""
    driver = await db.users.find_one({
        "role": UserRole.DRIVER,
        "is_active": True
    })
    
    if driver:
        await db.trips.update_one(
            {"id": trip_id},
            {
                "$set": {
                    "driver_id": driver["id"],
                    "driver_name": driver["name"],
                    "driver_phone": driver.get("phone", ""),
                    "vehicle_info": driver.get("vehicle_info", "Auto compacto"),
                    "status": TripStatus.DRIVER_ASSIGNED
                }
            }
        )

@api_router.get("/trips", response_model=List[TripResponse])
async def get_trips(current_user: dict = Depends(get_current_user)):
    if current_user["role"] == UserRole.ADMIN:
        trips = await db.trips.find().sort("created_at", -1).to_list(100)
    elif current_user["role"] == UserRole.DRIVER:
        trips = await db.trips.find({"driver_id": current_user["id"]}).sort("created_at", -1).to_list(100)
    else:
        trips = await db.trips.find({"customer_id": current_user["id"]}).sort("created_at", -1).to_list(100)
    
    return [TripResponse(**t) for t in trips]

@api_router.get("/trips/{trip_id}", response_model=TripResponse)
async def get_trip(trip_id: str, current_user: dict = Depends(get_current_user)):
    trip = await db.trips.find_one({"id": trip_id})
    if not trip:
        raise HTTPException(status_code=404, detail="Viaje no encontrado")
    return TripResponse(**trip)

@api_router.put("/trips/{trip_id}/status")
async def update_trip_status(trip_id: str, status: str, current_user: dict = Depends(get_current_user)):
    trip = await db.trips.find_one({"id": trip_id})
    if not trip:
        raise HTTPException(status_code=404, detail="Viaje no encontrado")
    
    update_data = {"status": status}
    
    if status == TripStatus.IN_PROGRESS:
        update_data["started_at"] = datetime.utcnow()
    
    if status == TripStatus.COMPLETED:
        update_data["completed_at"] = datetime.utcnow()
        update_data["final_price"] = trip["estimated_price"]
        
        # Charge customer
        await db.users.update_one(
            {"id": trip["customer_id"]},
            {"$inc": {"wallet_balance": -trip["estimated_price"]}}
        )
        
        # Pay driver (80% of fare)
        driver_earning = trip["estimated_price"] * 0.8
        if trip.get("driver_id"):
            await db.users.update_one(
                {"id": trip["driver_id"]},
                {"$inc": {"wallet_balance": driver_earning, "total_trips": 1}}
            )
            await db.transactions.insert_one({
                "id": str(uuid.uuid4()),
                "user_id": trip["driver_id"],
                "type": TransactionType.EARNING,
                "amount": driver_earning,
                "balance_after": 0,
                "description": f"Viaje completado - #{trip_id[:8]}",
                "created_at": datetime.utcnow()
            })
        
        # Create transaction for customer
        await db.transactions.insert_one({
            "id": str(uuid.uuid4()),
            "user_id": trip["customer_id"],
            "type": TransactionType.PAYMENT,
            "amount": -trip["estimated_price"],
            "balance_after": 0,
            "description": f"Viaje a {trip['destination_address'][:30]}",
            "created_at": datetime.utcnow()
        })
    
    await db.trips.update_one({"id": trip_id}, {"$set": update_data})
    
    return {"message": "Estado actualizado"}

@api_router.put("/trips/{trip_id}/rate")
async def rate_trip(trip_id: str, rating: float, current_user: dict = Depends(get_current_user)):
    if rating < 1 or rating > 5:
        raise HTTPException(status_code=400, detail="Calificación debe ser entre 1 y 5")
    
    trip = await db.trips.find_one({"id": trip_id})
    if not trip:
        raise HTTPException(status_code=404, detail="Viaje no encontrado")
    
    await db.trips.update_one({"id": trip_id}, {"$set": {"rating": rating}})
    
    # Update driver rating
    if trip.get("driver_id"):
        driver_trips = await db.trips.find({
            "driver_id": trip["driver_id"],
            "rating": {"$exists": True, "$ne": None}
        }).to_list(1000)
        
        if driver_trips:
            avg_rating = sum(t["rating"] for t in driver_trips) / len(driver_trips)
            await db.users.update_one(
                {"id": trip["driver_id"]},
                {"$set": {"rating": round(avg_rating, 2)}}
            )
    
    return {"message": "Calificación guardada"}

# ==================== WALLET ENDPOINTS ====================

@api_router.get("/wallet/balance")
async def get_wallet_balance(current_user: dict = Depends(get_current_user)):
    return {"balance": current_user["wallet_balance"]}

@api_router.get("/wallet/transactions", response_model=List[TransactionResponse])
async def get_transactions(current_user: dict = Depends(get_current_user)):
    transactions = await db.transactions.find(
        {"user_id": current_user["id"]}
    ).sort("created_at", -1).to_list(100)
    
    return [TransactionResponse(**t) for t in transactions]

@api_router.post("/wallet/deposit")
async def deposit(deposit: DepositCreate, current_user: dict = Depends(get_current_user)):
    if deposit.amount <= 0:
        raise HTTPException(status_code=400, detail="Monto debe ser mayor a 0")
    
    new_balance = current_user["wallet_balance"] + deposit.amount
    
    await db.users.update_one(
        {"id": current_user["id"]},
        {"$set": {"wallet_balance": new_balance}}
    )
    
    await db.transactions.insert_one({
        "id": str(uuid.uuid4()),
        "user_id": current_user["id"],
        "type": TransactionType.DEPOSIT,
        "amount": deposit.amount,
        "balance_after": new_balance,
        "description": "Recarga de saldo",
        "created_at": datetime.utcnow()
    })
    
    return {"message": "Depósito exitoso", "new_balance": new_balance}

@api_router.post("/wallet/transfer")
async def transfer(transfer: TransferCreate, current_user: dict = Depends(get_current_user)):
    if transfer.amount <= 0:
        raise HTTPException(status_code=400, detail="Monto debe ser mayor a 0")
    
    if current_user["wallet_balance"] < transfer.amount:
        raise HTTPException(status_code=400, detail="Saldo insuficiente")
    
    # Find recipient
    recipient = await db.users.find_one({"email": transfer.recipient_email})
    if not recipient:
        raise HTTPException(status_code=404, detail="Usuario no encontrado")
    
    if recipient["id"] == current_user["id"]:
        raise HTTPException(status_code=400, detail="No puedes transferirte a ti mismo")
    
    # Update balances
    sender_new_balance = current_user["wallet_balance"] - transfer.amount
    recipient_new_balance = recipient["wallet_balance"] + transfer.amount
    
    await db.users.update_one(
        {"id": current_user["id"]},
        {"$set": {"wallet_balance": sender_new_balance}}
    )
    
    await db.users.update_one(
        {"id": recipient["id"]},
        {"$set": {"wallet_balance": recipient_new_balance}}
    )
    
    # Create transactions
    await db.transactions.insert_one({
        "id": str(uuid.uuid4()),
        "user_id": current_user["id"],
        "type": TransactionType.TRANSFER_SENT,
        "amount": -transfer.amount,
        "balance_after": sender_new_balance,
        "description": f"Transferencia a {recipient['name']}",
        "related_user_id": recipient["id"],
        "related_user_name": recipient["name"],
        "created_at": datetime.utcnow()
    })
    
    await db.transactions.insert_one({
        "id": str(uuid.uuid4()),
        "user_id": recipient["id"],
        "type": TransactionType.TRANSFER_RECEIVED,
        "amount": transfer.amount,
        "balance_after": recipient_new_balance,
        "description": f"Transferencia de {current_user['name']}",
        "related_user_id": current_user["id"],
        "related_user_name": current_user["name"],
        "created_at": datetime.utcnow()
    })
    
    return {
        "message": f"Transferencia exitosa a {recipient['name']}",
        "new_balance": sender_new_balance
    }

# ==================== CONEKTA PAYMENT ENDPOINTS ====================

# Conekta Configuration (set your keys in .env)
CONEKTA_PRIVATE_KEY = os.environ.get('CONEKTA_PRIVATE_KEY', '')
CONEKTA_PUBLIC_KEY = os.environ.get('CONEKTA_PUBLIC_KEY', '')

class PaymentMethod:
    CARD = "card"
    OXXO = "oxxo"
    SPEI = "spei"

class PaymentRequest(BaseModel):
    amount: float  # Amount in pesos
    payment_method: str = PaymentMethod.CARD
    description: Optional[str] = None

class OXXOPaymentResponse(BaseModel):
    reference: str
    barcode_url: str
    expires_at: str
    amount: float

class SPEIPaymentResponse(BaseModel):
    clabe: str
    bank: str
    expires_at: str
    amount: float

@api_router.get("/payments/config")
async def get_payment_config():
    """Get public payment configuration"""
    return {
        "public_key": CONEKTA_PUBLIC_KEY,
        "methods_available": ["card", "oxxo", "spei"],
        "currency": "MXN",
        "min_amount": 10,
        "conekta_configured": bool(CONEKTA_PRIVATE_KEY)
    }

@api_router.post("/payments/create-order")
async def create_payment_order(
    request: PaymentRequest,
    current_user: dict = Depends(get_current_user)
):
    """Create a payment order for wallet top-up"""
    
    if not CONEKTA_PRIVATE_KEY:
        # Demo mode - simulate payment
        return await simulate_payment(request, current_user)
    
    # Real Conekta integration would go here
    # For now, use simulation
    return await simulate_payment(request, current_user)

async def simulate_payment(request: PaymentRequest, current_user: dict):
    """Simulate payment for demo/testing"""
    payment_id = str(uuid.uuid4())
    
    if request.payment_method == PaymentMethod.OXXO:
        # Generate OXXO reference
        reference = ''.join([str(random.randint(0, 9)) for _ in range(14)])
        expires = datetime.utcnow() + timedelta(days=3)
        
        await db.pending_payments.insert_one({
            "id": payment_id,
            "user_id": current_user["id"],
            "amount": request.amount,
            "method": "oxxo",
            "reference": reference,
            "status": "pending",
            "expires_at": expires,
            "created_at": datetime.utcnow()
        })
        
        return {
            "payment_id": payment_id,
            "method": "oxxo",
            "reference": reference,
            "barcode_url": f"https://barcode.example.com/{reference}",
            "expires_at": expires.isoformat(),
            "amount": request.amount,
            "instructions": "Paga en cualquier OXXO con este número de referencia"
        }
    
    elif request.payment_method == PaymentMethod.SPEI:
        # Generate CLABE
        clabe = '6461800' + ''.join([str(random.randint(0, 9)) for _ in range(11)])
        expires = datetime.utcnow() + timedelta(hours=72)
        
        await db.pending_payments.insert_one({
            "id": payment_id,
            "user_id": current_user["id"],
            "amount": request.amount,
            "method": "spei",
            "clabe": clabe,
            "status": "pending",
            "expires_at": expires,
            "created_at": datetime.utcnow()
        })
        
        return {
            "payment_id": payment_id,
            "method": "spei",
            "clabe": clabe,
            "bank": "STP",
            "beneficiary": "Iovoi MX",
            "concept": f"Recarga {current_user['id'][:8]}",
            "expires_at": expires.isoformat(),
            "amount": request.amount,
            "instructions": "Realiza una transferencia SPEI a esta CLABE"
        }
    
    else:
        # Card payment - simulate instant success
        new_balance = current_user["wallet_balance"] + request.amount
        
        await db.users.update_one(
            {"id": current_user["id"]},
            {"$set": {"wallet_balance": new_balance}}
        )
        
        await db.transactions.insert_one({
            "id": str(uuid.uuid4()),
            "user_id": current_user["id"],
            "type": TransactionType.DEPOSIT,
            "amount": request.amount,
            "balance_after": new_balance,
            "description": f"Recarga con tarjeta",
            "created_at": datetime.utcnow()
        })
        
        return {
            "payment_id": payment_id,
            "method": "card",
            "status": "completed",
            "amount": request.amount,
            "new_balance": new_balance,
            "message": "Pago procesado exitosamente"
        }

@api_router.post("/payments/confirm/{payment_id}")
async def confirm_payment(payment_id: str):
    """Confirm a pending payment (webhook simulation)"""
    
    payment = await db.pending_payments.find_one({"id": payment_id})
    if not payment:
        raise HTTPException(status_code=404, detail="Pago no encontrado")
    
    if payment["status"] == "completed":
        return {"message": "Pago ya fue procesado"}
    
    # Update payment status
    await db.pending_payments.update_one(
        {"id": payment_id},
        {"$set": {"status": "completed"}}
    )
    
    # Add to user balance
    user = await db.users.find_one({"id": payment["user_id"]})
    new_balance = user["wallet_balance"] + payment["amount"]
    
    await db.users.update_one(
        {"id": payment["user_id"]},
        {"$set": {"wallet_balance": new_balance}}
    )
    
    # Create transaction
    await db.transactions.insert_one({
        "id": str(uuid.uuid4()),
        "user_id": payment["user_id"],
        "type": TransactionType.DEPOSIT,
        "amount": payment["amount"],
        "balance_after": new_balance,
        "description": f"Recarga via {payment['method'].upper()}",
        "created_at": datetime.utcnow()
    })
    
    return {
        "message": "Pago confirmado",
        "new_balance": new_balance
    }

@api_router.get("/payments/pending")
async def get_pending_payments(current_user: dict = Depends(get_current_user)):
    """Get user's pending payments"""
    payments = await db.pending_payments.find({
        "user_id": current_user["id"],
        "status": "pending"
    }).to_list(20)
    
    return [{
        "id": p["id"],
        "amount": p["amount"],
        "method": p["method"],
        "reference": p.get("reference") or p.get("clabe"),
        "expires_at": p["expires_at"].isoformat(),
        "created_at": p["created_at"].isoformat()
    } for p in payments]

# ==================== ADMIN ENDPOINTS ====================

@api_router.get("/admin/stats")
async def get_admin_stats(current_user: dict = Depends(get_current_user)):
    if current_user["role"] != UserRole.ADMIN:
        raise HTTPException(status_code=403, detail="Solo administradores")
    
    total_users = await db.users.count_documents({})
    total_businesses = await db.businesses.count_documents({})
    total_orders = await db.orders.count_documents({})
    total_trips = await db.trips.count_documents({})
    
    # Revenue calculations
    orders = await db.orders.find({"status": OrderStatus.DELIVERED}).to_list(1000)
    total_order_revenue = sum(o.get("total", 0) for o in orders)
    
    trips = await db.trips.find({"status": TripStatus.COMPLETED}).to_list(1000)
    total_trip_revenue = sum(t.get("final_price", 0) for t in trips)
    
    return {
        "total_users": total_users,
        "total_businesses": total_businesses,
        "total_orders": total_orders,
        "total_trips": total_trips,
        "total_order_revenue": total_order_revenue,
        "total_trip_revenue": total_trip_revenue,
        "total_revenue": total_order_revenue + total_trip_revenue
    }

@api_router.get("/admin/users", response_model=List[UserResponse])
async def get_all_users(current_user: dict = Depends(get_current_user)):
    if current_user["role"] != UserRole.ADMIN:
        raise HTTPException(status_code=403, detail="Solo administradores")
    
    users = await db.users.find().to_list(1000)
    return [UserResponse(**u) for u in users]

@api_router.put("/admin/users/{user_id}/toggle-active")
async def toggle_user_active(user_id: str, current_user: dict = Depends(get_current_user)):
    if current_user["role"] != UserRole.ADMIN:
        raise HTTPException(status_code=403, detail="Solo administradores")
    
    user = await db.users.find_one({"id": user_id})
    if not user:
        raise HTTPException(status_code=404, detail="Usuario no encontrado")
    
    new_status = not user.get("is_active", True)
    await db.users.update_one({"id": user_id}, {"$set": {"is_active": new_status}})
    
    return {"message": f"Usuario {'activado' if new_status else 'desactivado'}"}

# ==================== SEED DATA ====================

@api_router.post("/seed")
async def seed_data():
    """Create test data including bots"""
    
    # Clear existing data
    await db.users.delete_many({})
    await db.businesses.delete_many({})
    await db.products.delete_many({})
    await db.orders.delete_many({})
    await db.trips.delete_many({})
    await db.transactions.delete_many({})
    
    # Create Admin
    admin = {
        "id": str(uuid.uuid4()),
        "email": "admin@iovoi.mx",
        "password": hash_password("admin123"),
        "name": "Administrador Iovoi",
        "phone": "614-000-0000",
        "role": UserRole.ADMIN,
        "wallet_balance": 10000.0,
        "profile_image": None,
        "is_active": True,
        "is_verified": True,
        "rating": 5.0,
        "total_trips": 0,
        "total_deliveries": 0,
        "vehicle_info": None,
        "created_at": datetime.utcnow()
    }
    await db.users.insert_one(admin)
    
    # Create Delivery Bots
    delivery_bots = [
        {"name": "Carlos Repartidor", "phone": "614-111-1111", "vehicle_info": "Moto Honda 150"},
        {"name": "María Entregas", "phone": "614-222-2222", "vehicle_info": "Bicicleta eléctrica"},
        {"name": "Juan Express", "phone": "614-333-3333", "vehicle_info": "Moto Italika 125"},
    ]
    
    for bot in delivery_bots:
        await db.users.insert_one({
            "id": str(uuid.uuid4()),
            "email": f"{bot['name'].lower().replace(' ', '.')}@iovoi.mx",
            "password": hash_password("bot123"),
            "name": bot["name"],
            "phone": bot["phone"],
            "role": UserRole.DELIVERY,
            "wallet_balance": random.uniform(100, 500),
            "profile_image": None,
            "is_active": True,
            "is_verified": True,
            "rating": round(random.uniform(4.5, 5.0), 1),
            "total_trips": 0,
            "total_deliveries": random.randint(50, 200),
            "vehicle_info": bot["vehicle_info"],
            "created_at": datetime.utcnow()
        })
    
    # Create Driver Bots
    driver_bots = [
        {"name": "Roberto Chofer", "phone": "614-444-4444", "vehicle_info": "Nissan Versa 2022 - Gris"},
        {"name": "Ana Conductora", "phone": "614-555-5555", "vehicle_info": "Chevrolet Aveo 2021 - Blanco"},
        {"name": "Pedro Viajes", "phone": "614-666-6666", "vehicle_info": "Volkswagen Vento 2023 - Negro"},
    ]
    
    for bot in driver_bots:
        await db.users.insert_one({
            "id": str(uuid.uuid4()),
            "email": f"{bot['name'].lower().replace(' ', '.')}@iovoi.mx",
            "password": hash_password("bot123"),
            "name": bot["name"],
            "phone": bot["phone"],
            "role": UserRole.DRIVER,
            "wallet_balance": random.uniform(200, 1000),
            "profile_image": None,
            "is_active": True,
            "is_verified": True,
            "rating": round(random.uniform(4.5, 5.0), 1),
            "total_trips": random.randint(100, 500),
            "total_deliveries": 0,
            "vehicle_info": bot["vehicle_info"],
            "created_at": datetime.utcnow()
        })
    
    # Create Business Owner
    business_owner = {
        "id": str(uuid.uuid4()),
        "email": "comercio@iovoi.mx",
        "password": hash_password("comercio123"),
        "name": "Dueño de Comercios",
        "phone": "614-777-7777",
        "role": UserRole.BUSINESS,
        "wallet_balance": 5000.0,
        "profile_image": None,
        "is_active": True,
        "is_verified": True,
        "rating": 5.0,
        "total_trips": 0,
        "total_deliveries": 0,
        "vehicle_info": None,
        "created_at": datetime.utcnow()
    }
    await db.users.insert_one(business_owner)
    
    # Create Test Customer
    test_customer = {
        "id": str(uuid.uuid4()),
        "email": "cliente@iovoi.mx",
        "password": hash_password("cliente123"),
        "name": "Cliente Prueba",
        "phone": "614-888-8888",
        "role": UserRole.CUSTOMER,
        "wallet_balance": 1000.0,
        "profile_image": None,
        "is_active": True,
        "is_verified": True,
        "rating": 5.0,
        "total_trips": 0,
        "total_deliveries": 0,
        "vehicle_info": None,
        "created_at": datetime.utcnow()
    }
    await db.users.insert_one(test_customer)
    
    # Create Restaurants/Businesses
    businesses_data = [
        {
            "name": "Tacos El Paisa",
            "description": "Los mejores tacos de Chihuahua",
            "category": "restaurant",
            "address": "Av. Tecnológico 1234, Chihuahua",
            "phone": "614-100-1001",
            "latitude": 28.6353,
            "longitude": -106.0889,
            "products": [
                {"name": "Taco de Asada", "description": "Taco de carne asada con cebolla y cilantro", "price": 0, "category": "tacos"},
                {"name": "Taco de Pastor", "description": "Taco al pastor con piña", "price": 0, "category": "tacos"},
                {"name": "Quesadilla", "description": "Quesadilla de queso con carne", "price": 0, "category": "quesadillas"},
                {"name": "Orden de Nachos", "description": "Nachos con queso y jalapeño", "price": 0, "category": "antojitos"},
                {"name": "Refresco", "description": "Refresco de lata", "price": 0, "category": "bebidas"},
            ]
        },
        {
            "name": "Pizzas Don Luigi",
            "description": "Pizza artesanal italiana",
            "category": "restaurant",
            "address": "Calle Libertad 567, Centro",
            "phone": "614-100-1002",
            "latitude": 28.6380,
            "longitude": -106.0850,
            "products": [
                {"name": "Pizza Pepperoni", "description": "Pizza con pepperoni y queso mozzarella", "price": 0, "category": "pizzas"},
                {"name": "Pizza Hawaiana", "description": "Pizza con jamón y piña", "price": 0, "category": "pizzas"},
                {"name": "Pizza Suprema", "description": "Pizza con todo", "price": 0, "category": "pizzas"},
                {"name": "Alitas BBQ", "description": "6 alitas con salsa BBQ", "price": 0, "category": "entradas"},
                {"name": "Coca-Cola 2L", "description": "Refresco familiar", "price": 0, "category": "bebidas"},
            ]
        },
        {
            "name": "Hamburguesas El Gordo",
            "description": "Hamburguesas al carbón estilo americano",
            "category": "restaurant",
            "address": "Periférico de la Juventud 890",
            "phone": "614-100-1003",
            "latitude": 28.6420,
            "longitude": -106.0920,
            "products": [
                {"name": "Hamburguesa Clásica", "description": "Carne, lechuga, tomate y queso", "price": 0, "category": "hamburguesas"},
                {"name": "Hamburguesa Doble", "description": "Doble carne con tocino", "price": 0, "category": "hamburguesas"},
                {"name": "Papas Fritas", "description": "Papas fritas grandes", "price": 0, "category": "complementos"},
                {"name": "Hot Dog", "description": "Hot dog con todo", "price": 0, "category": "hot dogs"},
                {"name": "Malteada", "description": "Malteada de chocolate o vainilla", "price": 0, "category": "bebidas"},
            ]
        },
        {
            "name": "Farmacia del Ahorro",
            "description": "Tu farmacia de confianza",
            "category": "pharmacy",
            "address": "Av. Universidad 234",
            "phone": "614-100-1004",
            "latitude": 28.6300,
            "longitude": -106.0800,
            "products": [
                {"name": "Paracetamol 500mg", "description": "Caja con 20 tabletas", "price": 0, "category": "medicamentos"},
                {"name": "Vitamina C", "description": "Frasco con 100 tabletas", "price": 0, "category": "vitaminas"},
                {"name": "Curitas", "description": "Caja con 50 curitas", "price": 0, "category": "primeros auxilios"},
                {"name": "Alcohol", "description": "Botella 500ml", "price": 0, "category": "primeros auxilios"},
                {"name": "Jabón antibacterial", "description": "Barra de 120g", "price": 0, "category": "higiene"},
            ]
        },
        {
            "name": "Mini Super Express",
            "description": "Todo lo que necesitas cerca de ti",
            "category": "store",
            "address": "Calle Ocampo 456",
            "phone": "614-100-1005",
            "latitude": 28.6330,
            "longitude": -106.0860,
            "products": [
                {"name": "Leche 1L", "description": "Leche entera", "price": 0, "category": "lácteos"},
                {"name": "Pan Bimbo", "description": "Pan blanco grande", "price": 0, "category": "panadería"},
                {"name": "Huevo 12pz", "description": "Docena de huevos", "price": 0, "category": "básicos"},
                {"name": "Arroz 1kg", "description": "Arroz blanco", "price": 0, "category": "básicos"},
                {"name": "Agua 1.5L", "description": "Agua natural", "price": 0, "category": "bebidas"},
            ]
        },
        {
            "name": "Sushi Sakura",
            "description": "Auténtico sushi japonés",
            "category": "restaurant",
            "address": "Av. Vallarta 789",
            "phone": "614-100-1006",
            "latitude": 28.6400,
            "longitude": -106.0950,
            "products": [
                {"name": "Rollo California", "description": "8 piezas con surimi y aguacate", "price": 0, "category": "rollos"},
                {"name": "Rollo Filadelfia", "description": "8 piezas con salmón y queso crema", "price": 0, "category": "rollos"},
                {"name": "Sashimi Mixto", "description": "12 piezas variadas", "price": 0, "category": "sashimi"},
                {"name": "Tempura de Camarón", "description": "6 camarones empanizados", "price": 0, "category": "entradas"},
                {"name": "Té Verde", "description": "Té verde caliente", "price": 0, "category": "bebidas"},
            ]
        }
    ]
    
    for biz_data in businesses_data:
        products = biz_data.pop("products")
        business_id = str(uuid.uuid4())
        
        biz_dict = {
            "id": business_id,
            "owner_id": business_owner["id"],
            **biz_data,
            "image": None,
            "rating": round(random.uniform(4.0, 5.0), 1),
            "is_active": True,
            "is_open": True,
            "created_at": datetime.utcnow()
        }
        await db.businesses.insert_one(biz_dict)
        
        # Create products
        for prod in products:
            await db.products.insert_one({
                "id": str(uuid.uuid4()),
                "business_id": business_id,
                **prod,
                "image": None,
                "is_available": True,
                "created_at": datetime.utcnow()
            })
    
    return {
        "message": "Datos de prueba creados exitosamente",
        "credentials": {
            "admin": {"email": "admin@iovoi.mx", "password": "admin123"},
            "comercio": {"email": "comercio@iovoi.mx", "password": "comercio123"},
            "cliente": {"email": "cliente@iovoi.mx", "password": "cliente123"},
            "bots": "Todos los bots tienen contraseña: bot123"
        }
    }

# ==================== HEALTH CHECK ====================

@api_router.get("/health")
async def health_check():
    return {"status": "healthy", "app": "Iovoi API", "version": "1.0.0"}

# Include router
app.include_router(api_router)

# CORS
app.add_middleware(
    CORSMiddleware,
    allow_credentials=True,
    allow_origins=["*"],
    allow_methods=["*"],
    allow_headers=["*"],
)

# Logging
logging.basicConfig(
    level=logging.INFO,
    format='%(asctime)s - %(name)s - %(levelname)s - %(message)s'
)
logger = logging.getLogger(__name__)

@app.on_event("shutdown")
async def shutdown_db_client():
    client.close()
