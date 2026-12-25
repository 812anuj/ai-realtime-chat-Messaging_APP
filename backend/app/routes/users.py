from fastapi import APIRouter, Depends, Query, UploadFile, File, HTTPException
from sqlalchemy.orm import Session

from app.database.connection import get_db
from app.models.user import User
from app.schemas.user import UserResponse, UserProfileUpdate
from app.core.dependencies import get_current_user

import uuid
from io import BytesIO
from pathlib import Path

from PIL import Image, ImageOps

router = APIRouter(
    prefix="/users",
    tags=["Users"]
)

# -------------------------------
# Get All Users
# -------------------------------

@router.get(
    "/",
    response_model=list[UserResponse]
)
def get_all_users(
    skip: int = Query(0, ge=0),
    limit: int = Query(20, ge=1, le=100),
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    users = db.query(User).filter(
        User.id != current_user.id
    ).order_by(
        User.username.asc()
    ).offset(skip).limit(limit).all()

    return users

# -------------------------------
# Search Users
# -------------------------------

@router.get(
    "/search",
    response_model=list[UserResponse]
)
def search_users(
    q: str = Query(
        ...,
        min_length=3,
        max_length=50,
        description="Search term for username or email"
    ),
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):              
    # Remove unneeded characters from search term
    search_term = q.strip()

    # search for users by username or email
    users = db.query(User).filter(
        User.id != current_user.id,
        (
            User.username.ilike(f"%{search_term}%") |
            User.email.ilike(f"%{search_term}%")
        )
    ).limit(20).all()

    return users

#-------------------------------
# Profile  
#-------------------------------

@router.get("/profile")
def get_my_profile(
    current_user: User = Depends(get_current_user)
):
    return {
        "id": current_user.id,
        "username": current_user.username,
        "email": current_user.email,
        "full_name": current_user.full_name,
        "bio": current_user.bio,
        "avatar_url": current_user.avatar_url,
        "is_online": current_user.is_online
    }
 


@router.patch("/profile")
def update_my_profile(
    profile_data: UserProfileUpdate,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    # STEP 1: Get only fields provided by the user
    update_data = profile_data.model_dump(
        exclude_unset=True
    )

    # STEP 2: Update the user's profile
    for field, value in update_data.items():
        setattr(current_user, field, value)

    # STEP 3: Save changes in database
    db.commit()
    db.refresh(current_user)

    # STEP 4: Return updated profile
    return {
        "message": "Profile updated successfully",
        "profile": {
            "id": current_user.id,
            "username": current_user.username,
            "email": current_user.email,
            "full_name": current_user.full_name,
            "bio": current_user.bio,
            "avatar_url": current_user.avatar_url,
            "is_online": current_user.is_online
        }
    }


# Avatar


@router.post("/profile/avatar")
async def upload_profile_avatar(
    file: UploadFile = File(...),
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    upload_dir = (
        Path(__file__).resolve().parents[2]
        / "uploads"
        / "avatars"
    )
    upload_dir.mkdir(parents=True, exist_ok=True)

    allowed_types = {
        "image/jpeg": ("JPEG", ".jpg"),
        "image/png": ("PNG", ".png"),
        "image/webp": ("WEBP", ".webp")
    }

    new_file_path = None

    try:
        # STEP 1: Validate content type
        if file.content_type not in allowed_types:
            raise HTTPException(
                status_code=400,
                detail="Only JPG, PNG and WEBP are allowed"
            )

        # STEP 2: Read image
        file_content = await file.read()

        if not file_content:
            raise HTTPException(
                status_code=400,
                detail="Image is empty"
            )

        if len(file_content) > 5 * 1024 * 1024:
            raise HTTPException(
                status_code=400,
                detail="Maximum image size is 5 MB"
            )

        expected_format, extension = allowed_types[file.content_type]

        # STEP 3: Verify actual image format
        try:
            with Image.open(BytesIO(file_content)) as image:
                if image.format != expected_format:
                    raise HTTPException(
                        status_code=400,
                        detail="Image content does not match its file type"
                    )

                image.verify()

            # Reopen and validate dimensions
            with Image.open(BytesIO(file_content)) as image:
                if image.width > 4096 or image.height > 4096:
                    raise HTTPException(
                        status_code=400,
                        detail="Image dimensions cannot exceed 4096 x 4096"
                    )

                if image.width * image.height > 16_000_000:
                    raise HTTPException(
                        status_code=400,
                        detail="Image dimensions are too large"
                    )

                # Correct image orientation
                image = ImageOps.exif_transpose(image)

                # Remove metadata by creating a fresh image
                if expected_format == "JPEG":
                    image = image.convert("RGB")
                elif expected_format == "PNG":
                    image = image.convert("RGBA")
                else:
                    image = image.convert("RGB")

                output = BytesIO()
                image.save(output, format=expected_format)

        except HTTPException:
            raise

        except Exception:
            raise HTTPException(
                status_code=400,
                detail="Invalid or unsupported image"
            )

        # STEP 4: Generate unique filename
        filename = f"{uuid.uuid4().hex}{extension}"
        new_file_path = upload_dir / filename

        # STEP 5: Save processed image
        new_file_path.write_bytes(output.getvalue())

        # STEP 6: Remember old avatar path
        old_avatar_url = current_user.avatar_url

        # STEP 7: Update database
        current_user.avatar_url = f"/uploads/avatars/{filename}"

        db.commit()
        db.refresh(current_user)

        # STEP 8: Delete old avatar after successful commit
        if old_avatar_url:
            old_path = (upload_dir / Path(old_avatar_url).name).resolve()

            if old_path.parent == upload_dir.resolve():
                old_path.unlink(missing_ok=True)

        return {
            "message": "Profile picture uploaded successfully",
            "avatar_url": current_user.avatar_url
        }

    except HTTPException:
        if new_file_path and new_file_path.exists():
            new_file_path.unlink(missing_ok=True)
        raise

    except Exception:
        db.rollback()

        if new_file_path and new_file_path.exists():
            new_file_path.unlink(missing_ok=True)

        raise HTTPException(
            status_code=500,
            detail="Could not upload profile picture"
        )

    finally:
        await file.close()


@router.delete("/profile/avatar")
def delete_profile_avatar(
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    if not current_user.avatar_url:
        raise HTTPException(
            status_code=404,
            detail="No profile picture found"
        )

    upload_dir = (
        Path(__file__).resolve().parents[2]
        / "uploads"
        / "avatars"
    ).resolve()

    old_path = (
        upload_dir / Path(current_user.avatar_url).name
    ).resolve()

    # Remove avatar reference from database
    current_user.avatar_url = None

    try:
        db.commit()

        # Delete file after successful database update
        if old_path.parent == upload_dir:
            old_path.unlink(missing_ok=True)

        return {
            "message": "Profile picture deleted successfully",
            "avatar_url": None
        }

    except Exception:
        db.rollback()
        raise HTTPException(
            status_code=500,
            detail="Could not delete profile picture"
        )


