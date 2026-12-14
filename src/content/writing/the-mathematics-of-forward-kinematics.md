---
title: "The Mathematics of Forward Kinematics"
description: "How do we turn a robot's joint angles into its position and orientation? Let's explore the mathematics behind forward kinematics, from simple trigonometry to coordinate frames and homogeneous transformation matrices."
date: 2026-12-12
category: "Here comes Mathematics!"
tags: ["Robotics", "Forward Kinematics", "Kinematics", "Linear Algebra", "Mathematics"]
---

In the previous post, [How Does a Robot Know Where Its Hand Is?](../how-does-a-robot-know-where-its-hand-is/), we talked about how a robot knows where its hand is through something called forward kinematics. We established that if we know the structure of a robot and the configuration of its joints, we can calculate the position and orientation of its end-effector.

But how do we actually calculate it?

If you give me a robot with six joints and tell me the angle of each joint, how do I turn those six numbers into the position of its gripper in three-dimensional space? And more importantly, how do we develop a mathematical method that works regardless of whether the robot has two joints, six joints, or even twenty?

This is where things get interesting. Forward kinematics brings together several mathematical concepts that you might already be familiar with: trigonometry, vectors, matrices and coordinate transformations. Individually, none of these concepts is particularly complicated. The interesting part is how they come together to describe the geometry of a robot.

So, in this post, let's build the mathematics of forward kinematics from scratch.

## Formulating the Problem

Before we jump into the equations, let's first establish what we are trying to solve.

Imagine a robot arm consisting of several rigid links connected by joints. Each joint has a variable describing its current configuration. For a revolute joint, this variable is an angle. For a prismatic joint, it is a linear displacement.

We can collect all these joint variables into a vector:

$$
\mathbf{q} =
\begin{bmatrix}
q_1\\
q_2\\
\vdots\\
q_n
\end{bmatrix}
$$

This is called the **joint configuration vector**.

For a six-joint robot with only revolute joints, for example:

$$
\mathbf{q} =
\begin{bmatrix}
\theta_1\\
\theta_2\\
\theta_3\\
\theta_4\\
\theta_5\\
\theta_6
\end{bmatrix}
$$

These numbers describe the configuration of the robot in what we call joint space.

However, when we want the robot to interact with the physical world, joint angles are not always the most useful representation. If we want a robot to pick up a cup, we are probably more interested in where its gripper is positioned and which direction it is facing.

Forward kinematics provides a mapping between these representations:

$$
f:\mathcal{Q}\rightarrow SE(3)
$$

$$
T=f(\mathbf{q})
$$

Here, $\mathcal{Q}$ represents the robot's configuration space, while $SE(3)$ represents the set of rigid-body poses in three-dimensional space.

Don't worry too much about the notation $SE(3)$ for now. We will come back to it later.

For now, the important thing is that we provide the joint configuration as input, and forward kinematics returns the pose of the end-effector as output.

<section class="robot-activity shapes-activity math-activity" id="math-configuration" aria-labelledby="math-configuration-title">
  <h3 id="math-configuration-title">Joint Space vs. Cartesian Space</h3>
  <p class="activity-hint">Move either joint and compare the two input angles with the gripper’s pose. The dot at the gripper mount marks the position used in the calculation.</p>
  <div data-kinematics-math="configuration"></div>
  <noscript>At joint angles of 30° and 60°, the tool is at (1.732, 2) and points straight up.</noscript>
</section>

## Starting with a Little Trigonometry

Let's start with the simplest robot arm we can imagine: one revolute joint connected to a single rigid link of length $L$.

Suppose the base of the robot is located at the origin of a two-dimensional coordinate system. The joint rotates counterclockwise by an angle $\theta$, measured from the positive x-axis.

We want to calculate the position of the endpoint of the link.

<figure>
  <img src="../../images/kinematics-math/single-link.svg" width="560" height="240" alt="The link of length L forms a right triangle with horizontal side L cos θ and vertical side L sin θ." loading="lazy">
  <figcaption>The two projections give the tip’s coordinates in the base frame.</figcaption>
</figure>

If this looks familiar, it is because we have essentially constructed a right-angled triangle.

From basic trigonometry, we know that:

$$
\cos\theta=\frac{x}{L}
$$

and

$$
\sin\theta=\frac{y}{L}
$$

Rearranging these equations gives us:

$$
x=L\cos\theta
$$

$$
y=L\sin\theta
$$

We can combine them into a position vector:

$$
\boxed{
\mathbf{p}(\theta)=
\begin{bmatrix}
L\cos\theta\\
L\sin\theta
\end{bmatrix}
}
$$

And there it is. We have just derived the forward kinematics of a single-link planar robot.

For example, if our link is 2 units long and the joint rotates by 30 degrees, its endpoint becomes:

$$
x=2\cos(30^\circ)=\sqrt{3}
$$

$$
y=2\sin(30^\circ)=1
$$

So the endpoint is approximately located at $(1.732,1)$.

The joint configuration consists of just one angle, but that angle determines both Cartesian coordinates. If we attach a coordinate frame to the endpoint with its x-axis aligned with the link, the orientation of that frame is simply $\theta$.

<section class="robot-activity shapes-activity math-activity" id="math-single" aria-labelledby="math-single-title">
  <h3 id="math-single-title">Single-Link Kinematics</h3>
  <p class="activity-hint">Turn the link or change its length. Follow the green horizontal projection and the dashed brass vertical projection.</p>
  <div data-kinematics-math="single"></div>
  <noscript>A link of length 2 at 30° has projections of 1.732 along x and 1 along y.</noscript>
</section>

## What Happens When We Add Another Joint?

Things become slightly more interesting when we introduce a second link.

Consider a planar robot with two revolute joints, commonly referred to as a **2R robot**.

The first link has length $L_1$ and rotates by an angle $\theta_1$. The second link has length $L_2$ and rotates by an angle $\theta_2$ relative to the first link.

That last part is particularly important. The second joint angle is not measured relative to the global x-axis in our model. Instead, it describes how the second link rotates relative to the first link.

<figure>
  <img src="../../images/kinematics-math/two-link.svg" width="560" height="265" alt="The elbow angle starts at the dashed extension of the first link. The absolute angle starts at the horizontal." loading="lazy">
  <figcaption>Measured from the horizontal, the second link points at φ = θ₁ + θ₂.</figcaption>
</figure>

Let's break the problem into two smaller ones.

### Finding the Elbow

The position of the first link's endpoint, which we can think of as the elbow, is exactly the same calculation we performed earlier.

$$
\mathbf{p}_1=
\begin{bmatrix}
L_1\cos\theta_1\\
L_1\sin\theta_1
\end{bmatrix}
$$

### Finding the End-Effector

The second link starts at the elbow rather than at the origin.

Because the first link has already rotated by $\theta_1$, the absolute orientation of the second link is:

$$
\phi_2=\theta_1+\theta_2
$$

Its displacement from the elbow, expressed in the global coordinate frame, is therefore:

$$
\Delta\mathbf{p}_2=
\begin{bmatrix}
L_2\cos(\theta_1+\theta_2)\\
L_2\sin(\theta_1+\theta_2)
\end{bmatrix}
$$

To find the final position of the end-effector, we simply add the two vectors together.

$$
\mathbf{p}_{ee}=\mathbf{p}_1+\Delta\mathbf{p}_2
$$

Expanding this expression gives us:

$$
\boxed{
\begin{aligned}
x &= L_1\cos\theta_1
+L_2\cos(\theta_1+\theta_2)\\
y &= L_1\sin\theta_1
+L_2\sin(\theta_1+\theta_2)
\end{aligned}
}
$$

If we attach the end-effector's coordinate frame so that its x-axis aligns with the second link, its orientation is also given by:

$$
\boxed{
\phi=\theta_1+\theta_2
}
$$

Together, these three equations describe the pose of our two-link robot in a plane.

### A Worked Example

Suppose we have the following robot configuration:

- $L_1=2$
- $L_2=1$
- $\theta_1=30^\circ$
- $\theta_2=60^\circ$

Substituting these values into our equations:

$$
\begin{aligned}
x &= 2\cos30^\circ+1\cos90^\circ\\
&=2\left(\frac{\sqrt{3}}{2}\right)+0\\
&=\sqrt{3}
\end{aligned}
$$

Similarly,

$$
\begin{aligned}
y &= 2\sin30^\circ+1\sin90^\circ\\
&=2\left(\frac{1}{2}\right)+1\\
&=2
\end{aligned}
$$

The final end-effector pose is therefore:

$$
(x,y,\phi)\approx(1.732,2,90^\circ)
$$

Notice what happens here. Although the second joint angle is only 60 degrees, the second link is pointing directly upwards because it inherits the rotation of the first link.

This cumulative effect is one of the most important ideas in forward kinematics. Moving an earlier joint affects not only the link attached to that joint, but also the position and orientation of everything that comes after it.

<section class="robot-activity shapes-activity math-activity" id="math-two" aria-labelledby="math-two-title">
  <h3 id="math-two-title">Two-Link Robot Playground</h3>
  <p class="activity-hint">Bend the elbow, then turn the shoulder. Switch on the local axes or trace the path of the gripper as you move it.</p>
  <div data-kinematics-math="two"></div>
  <noscript>With lengths 2 and 1 and joint angles of 30° and 60°, the elbow is at (1.732, 1) and the tool is at (1.732, 2).</noscript>
</section>

## Why Trigonometry Alone Becomes Inconvenient

Technically, we can continue using this approach for a robot with more links.

For an n-link planar robot with revolute joints, the absolute orientation of the ith link is:

$$
\phi_i=\sum_{j=1}^{i}\theta_j
$$

The displacement contributed by that link is:

$$
\Delta\mathbf{p}_i=
\begin{bmatrix}
L_i\cos\phi_i\\
L_i\sin\phi_i
\end{bmatrix}
$$

Adding all the individual link displacements together gives us the final end-effector position:

$$
\mathbf{p}_{ee}=
\sum_{i=1}^{n}\Delta\mathbf{p}_i
$$

Or, written explicitly:

$$
\boxed{
x=\sum_{i=1}^{n}
L_i\cos\left(\sum_{j=1}^{i}\theta_j\right)
}
$$

$$
\boxed{
y=\sum_{i=1}^{n}
L_i\sin\left(\sum_{j=1}^{i}\theta_j\right)
}
$$

And its final orientation, assuming the tool frame is aligned with the final link, is:

$$
\phi=\sum_{i=1}^{n}\theta_i
$$

This works quite nicely in two dimensions, where all the joints rotate around parallel axes perpendicular to the plane.

However, real robot arms generally operate in three-dimensional space. Their joints can rotate around different axes, their links can have different offsets, and their geometry is not necessarily arranged in a single plane.

Unlike planar rotations, three-dimensional rotations around different axes cannot simply be added together to obtain the final orientation.

Trying to derive a separate collection of trigonometric equations for every possible robot architecture would quickly become impractical. What we need instead is a mathematical representation that allows us to describe each joint and link independently, and then combine them into a complete robot.

This is where linear algebra comes in.

## Coordinate Frames: Whose Perspective Are We Using?

Before introducing matrices, we need to understand what they are actually transforming.

Imagine that you are sitting inside a moving train. You place a cup of coffee on the table in front of you. From your perspective, the coffee is stationary. From the perspective of someone standing outside the train, however, the coffee is moving.

Neither description is incorrect. They are simply describing the same object relative to different coordinate frames.

The same idea applies to robotics.

A coordinate frame consists of an origin and a set of coordinate axes. Instead of describing everything relative to one global coordinate system, we can attach a local coordinate frame to different parts of the robot.

For our two-link robot, we might define:

- **Frame 0:** Located at the base of the robot, with fixed coordinate axes.
- **Frame 1:** Located at the elbow, with its x-axis aligned with the first link.
- **Frame 2:** Located at the end-effector, with its x-axis aligned with the second link.

<section class="robot-activity shapes-activity math-activity" id="math-frames" aria-labelledby="math-frames-title">
  <h3 id="math-frames-title">Coordinate Frame Explorer</h3>
  <p class="activity-hint">Choose the base, elbow or tool as your reference. Follow the numbered frame origins as you turn the joints.</p>
  <div data-kinematics-math="frames"></div>
  <noscript>In the worked example the tool is at (1.732, 2) in the base frame, (0.5, 0.866) in the elbow frame and (0, 0) in its own frame.</noscript>
</section>

A point can now be described relative to any of these frames.

We will use the notation:

$$
{}^a\mathbf{p}
$$

to represent a point expressed in coordinate frame $a$.

For example, the end-effector is located at:

$$
{}^2\mathbf{p}_{ee}=
\begin{bmatrix}
0\\
0
\end{bmatrix}
$$

relative to frame 2 because the origin of frame 2 is located at the end-effector itself.

However, relative to frame 1, that same point is located at:

$$
{}^1\mathbf{p}_{ee}=
\begin{bmatrix}
L_2\cos\theta_2\\
L_2\sin\theta_2
\end{bmatrix}
$$

And relative to the base frame, it is located at:

$$
{}^0\mathbf{p}_{ee}=
\begin{bmatrix}
L_1\cos\theta_1+L_2\cos(\theta_1+\theta_2)\\
L_1\sin\theta_1+L_2\sin(\theta_1+\theta_2)
\end{bmatrix}
$$

Notice that we are describing exactly the same physical point using three different sets of coordinates.

What we need now is a systematic way of converting coordinates from one frame to another without having to derive the entire expression from scratch every time.

## Understanding Rotation Matrices

Let's start by considering rotation without translation.

Suppose we have a vector:

$$
\mathbf{p}=
\begin{bmatrix}
x\\
y
\end{bmatrix}
$$

We want to rotate this vector counterclockwise by an angle $\theta$.

We could derive the new coordinates using trigonometry. But instead, let's think about what happens to the basis vectors of our coordinate system.

The original x-axis is represented by:

$$
\mathbf{e}_x=
\begin{bmatrix}
1\\0
\end{bmatrix}
$$

After rotating it by $\theta$, it becomes:

$$
\mathbf{e}'_x=
\begin{bmatrix}
\cos\theta\\
\sin\theta
\end{bmatrix}
$$

The original y-axis is represented by:

$$
\mathbf{e}_y=
\begin{bmatrix}
0\\1
\end{bmatrix}
$$

Since the y-axis is originally positioned 90 degrees counterclockwise from the x-axis, after applying the same rotation, it becomes:

$$
\mathbf{e}'_y=
\begin{bmatrix}
\cos(\theta+90^\circ)\\
\sin(\theta+90^\circ)
\end{bmatrix}
$$

Using the trigonometric identities:

$$
\cos(\theta+90^\circ)=-\sin\theta
$$

$$
\sin(\theta+90^\circ)=\cos\theta
$$

we obtain:

$$
\mathbf{e}'_y=
\begin{bmatrix}
-\sin\theta\\
\cos\theta
\end{bmatrix}
$$

By placing these transformed basis vectors next to each other as columns, we obtain the two-dimensional rotation matrix:

$$
\boxed{
R(\theta)=
\begin{bmatrix}
\cos\theta & -\sin\theta\\
\sin\theta & \cos\theta
\end{bmatrix}
}
$$

But why does this actually work?

Any vector can be expressed as a linear combination of the original basis vectors:

$$
\mathbf{p}=x\mathbf{e}_x+y\mathbf{e}_y
$$

After rotation, its coordinates become:

$$
\mathbf{p}'=x\mathbf{e}'_x+y\mathbf{e}'_y
$$

Substituting our rotated basis vectors:

$$
\mathbf{p}'=
x
\begin{bmatrix}
\cos\theta\\
\sin\theta
\end{bmatrix}
+
y
\begin{bmatrix}
-\sin\theta\\
\cos\theta
\end{bmatrix}
$$

Which is equivalent to matrix multiplication:

$$
\mathbf{p}'=R(\theta)\mathbf{p}
$$

Expanding the multiplication gives us:

$$
\begin{bmatrix}
x'\\y'
\end{bmatrix}
=
\begin{bmatrix}
x\cos\theta-y\sin\theta\\
x\sin\theta+y\cos\theta
\end{bmatrix}
$$

Instead of manually calculating the direction of every vector, we can now apply the same rotation matrix to any vector we want.

This same matrix can also be interpreted as describing the orientation of a rotated coordinate frame relative to the original frame. Its columns tell us where the axes of the rotated frame point when expressed in the original frame.

<section class="robot-activity shapes-activity math-activity" id="math-rotation" aria-labelledby="math-rotation-title">
  <h3 id="math-rotation-title">Rotation Matrix Playground</h3>
  <p class="activity-hint">Rotate the unit axes and change the input vector p. The green and brass columns give the coordinates of the rotated x′ and y′ arrows.</p>
  <div data-kinematics-math="rotation"></div>
  <noscript>At 90°, the first matrix column is (0, 1) and the second is (−1, 0). The vector (1, 0) rotates to (0, 1).</noscript>
</section>

### Some Interesting Properties of Rotation Matrices

Rotation matrices are not just arbitrary collections of numbers. They have several mathematical properties that make them particularly useful in robotics.

**1. Rotation preserves the length of a vector.**

If we rotate a vector, its direction changes, but its magnitude remains the same.

$$
\|R\mathbf{p}\|=\|\mathbf{p}\|
$$

This makes sense physically. Rotating a rigid robot link should not change its length.

**2. Rotation matrices are orthogonal.**

$$
R^TR=I
$$

We can verify this directly using our two-dimensional rotation matrix:

$$
R^TR=
\begin{bmatrix}
\cos\theta&\sin\theta\\
-\sin\theta&\cos\theta
\end{bmatrix}
\begin{bmatrix}
\cos\theta&-\sin\theta\\
\sin\theta&\cos\theta
\end{bmatrix}
$$

Multiplying the matrices gives us:

$$
R^TR=
\begin{bmatrix}
\cos^2\theta+\sin^2\theta&0\\
0&\cos^2\theta+\sin^2\theta
\end{bmatrix}
$$

Using the familiar identity:

$$
\cos^2\theta+\sin^2\theta=1
$$

we obtain:

$$
R^TR=
\begin{bmatrix}
1&0\\
0&1
\end{bmatrix}
=I
$$

An immediate consequence of this property is:

$$
\boxed{R^{-1}=R^T}
$$

This means that if we want to reverse a rotation, we can simply transpose its matrix.

**3. The determinant is equal to one.**

$$
\det(R)=1
$$

For our two-dimensional rotation matrix:

$$
\begin{aligned}
\det(R)
&=\cos^2\theta+\sin^2\theta\\
&=1
\end{aligned}
$$

This property ensures that the transformation preserves the handedness of the coordinate system rather than introducing a reflection.

Together, these properties define the group of proper two-dimensional rotation matrices, known as $SO(2)$, or the Special Orthogonal Group in two dimensions.

$$
SO(2)=
\left\{
R\in\mathbb{R}^{2\times2}
\mid R^TR=I,\ \det(R)=1
\right\}
$$

This might look unnecessarily mathematical at the moment, but these properties become particularly useful when we start working with three-dimensional rotations, robot orientation and optimisation.

## Rotation Is Not Enough

We can now describe how a vector rotates, but a robot's links do not all start at the same position.

Imagine that a local coordinate frame is rotated relative to the global frame, and its origin is also displaced from the global origin.

To convert a point from the local frame into the global frame, we need to account for both rotation and translation.

We can express this as:

$$
\boxed{
{}^0\mathbf{p}
=
{}^0R_1\,{}^1\mathbf{p}
+
{}^0\mathbf{t}_1
}
$$

Let's break down the notation:

- ${}^1\mathbf{p}$ is the point expressed in frame 1.
- ${}^0R_1$ describes the orientation of frame 1 relative to frame 0.
- ${}^0\mathbf{t}_1$ describes the position of frame 1's origin expressed in frame 0.
- ${}^0\mathbf{p}$ is the same point expressed in frame 0.

The rotation matrix converts the local coordinate components into the global coordinate directions. The translation vector then accounts for the displacement between the two frame origins.

### A Worked Example

Suppose a point is located at $(1,0)$ in its local coordinate frame.

The local frame is rotated by 90 degrees and translated by $(2,3)$ relative to the global frame.

Applying the rotation first:

$$
\begin{bmatrix}
0 & -1\\
1 & 0
\end{bmatrix}
\begin{bmatrix}
1\\0
\end{bmatrix}
=
\begin{bmatrix}
0\\1
\end{bmatrix}
$$

Then adding the translation:

$$
\begin{bmatrix}
0\\1
\end{bmatrix}
+
\begin{bmatrix}
2\\3
\end{bmatrix}
=
\begin{bmatrix}
2\\4
\end{bmatrix}
$$

The point is therefore located at $(2,4)$ in the global coordinate frame.

<section class="robot-activity shapes-activity math-activity" id="math-translation" aria-labelledby="math-translation-title">
  <h3 id="math-translation-title">Rotation and Translation Explorer</h3>
  <p class="activity-hint">Move the local frame and change the point inside it. The green arrow from the origin shows the rotation step. The dashed brass arrow adds the translation.</p>
  <div data-kinematics-math="translation"></div>
  <noscript>Rotating (1, 0) by 90° gives (0, 1). Translating by (2, 3) then gives (2, 4).</noscript>
</section>

This gives us a general method for transforming points between coordinate frames. However, we still have two separate operations: matrix multiplication and vector addition.

Wouldn't it be convenient if we could represent both operations using a single matrix?

## Homogeneous Transformation Matrices

This is where we introduce one of the most useful mathematical tools in robotics: the **homogeneous transformation matrix**.

The idea is surprisingly simple. Instead of representing a two-dimensional point using two coordinates, we introduce an additional coordinate equal to 1.

$$
\begin{bmatrix}
x\\y
\end{bmatrix}
\quad\longrightarrow\quad
\begin{bmatrix}
x\\y\\1
\end{bmatrix}
$$

This is known as a homogeneous coordinate representation of a point.

But why would we want to introduce an extra coordinate that doesn't actually represent a physical dimension?

The reason comes from a fundamental property of linear transformations. A linear transformation must satisfy:

$$
A\mathbf{0}=\mathbf{0}
$$

In other words, a linear transformation must map the origin to itself.

Translation, however, does not satisfy this property. If we translate the origin by a non-zero vector $\mathbf{t}$, we obtain:

$$
\mathbf{0}+\mathbf{t}=\mathbf{t}
$$

This means that translation cannot be represented using an ordinary two-dimensional linear transformation matrix.

By introducing homogeneous coordinates, we can represent rotation and translation together using a matrix in a higher-dimensional space.

We construct this matrix as follows:

$$
\boxed{
T=
\begin{bmatrix}
R & \mathbf{t}\\
\mathbf{0}^{T} & 1
\end{bmatrix}
}
$$

For a two-dimensional transformation, this becomes:

$$
T=
\begin{bmatrix}
\cos\theta & -\sin\theta & t_x\\
\sin\theta & \cos\theta & t_y\\
0 & 0 & 1
\end{bmatrix}
$$

Let's see what happens when we multiply this matrix by our homogeneous point.

$$
\begin{bmatrix}
\cos\theta & -\sin\theta & t_x\\
\sin\theta & \cos\theta & t_y\\
0 & 0 & 1
\end{bmatrix}
\begin{bmatrix}
x\\y\\1
\end{bmatrix}
$$

The result is:

$$
\begin{bmatrix}
x\cos\theta-y\sin\theta+t_x\\
x\sin\theta+y\cos\theta+t_y\\
1
\end{bmatrix}
$$

Which is exactly the same as:

$$
\mathbf{p}'=R\mathbf{p}+\mathbf{t}
$$

The extra coordinate allows us to incorporate translation into matrix multiplication. We haven't introduced another physical dimension; we have simply introduced a mathematical representation that makes our calculations more convenient.

### Why Do We Use 1 as the Extra Coordinate?

Interestingly, homogeneous coordinates also allow us to distinguish between a point and a direction vector.

A point is represented as:

$$
\tilde{\mathbf{p}}=
\begin{bmatrix}
x\\y\\1
\end{bmatrix}
$$

A direction vector can be represented as:

$$
\tilde{\mathbf{v}}=
\begin{bmatrix}
v_x\\v_y\\0
\end{bmatrix}
$$

If we apply a homogeneous transformation to a direction vector:

$$
T\tilde{\mathbf{v}}=
\begin{bmatrix}
R&\mathbf{t}\\
\mathbf{0}^T&1
\end{bmatrix}
\begin{bmatrix}
\mathbf{v}\\0
\end{bmatrix}
=
\begin{bmatrix}
R\mathbf{v}\\0
\end{bmatrix}
$$

Notice that the translation component disappears.

This makes sense because translating a coordinate frame changes the coordinates of a point, but it does not change a direction vector. A direction pointing upwards is still pointing upwards regardless of where its starting point is located.

This is a small but rather elegant property of homogeneous coordinates.

<figure>
  <img src="../../images/kinematics-math/homogeneous.svg" width="560" height="224" alt="A 3 by 3 matrix with a green 2 by 2 rotation block, a brass translation vector and the bottom row 0, 0, 1." loading="lazy">
  <figcaption>The blocks of a planar homogeneous transformation.</figcaption>
</figure>

## Chaining Transformations Together

Let's return to our two-link robot.

Instead of calculating the end-effector's position directly through trigonometry, we can describe the transformation between each pair of neighbouring coordinate frames.

We will use the notation:

$$
{}^aT_b
$$

to represent the pose of frame b relative to frame a. Equivalently, this matrix converts homogeneous point coordinates expressed in frame b into coordinates expressed in frame a.

The transformation from frame 1 into frame 0 is:

$$
{}^0T_1
$$

The transformation from frame 2 into frame 1 is:

$$
{}^1T_2
$$

If we want to express the end-effector frame directly relative to the base frame, we multiply the two matrices together:

$$
\boxed{
{}^0T_2={}^0T_1{}^1T_2
}
$$

We can understand why this works by considering an arbitrary point expressed in frame 2.

First, we convert it into frame 1:

$$
{}^1\tilde{\mathbf{p}}
=
{}^1T_2\,{}^2\tilde{\mathbf{p}}
$$

Then, we convert it from frame 1 into frame 0:

$$
{}^0\tilde{\mathbf{p}}
=
{}^0T_1\,{}^1\tilde{\mathbf{p}}
$$

Substituting the first equation into the second gives us:

$$
{}^0\tilde{\mathbf{p}}
=
{}^0T_1{}^1T_2\,{}^2\tilde{\mathbf{p}}
$$

Therefore:

$$
{}^0T_2={}^0T_1{}^1T_2
$$

A useful way of remembering the notation is to think of the neighbouring frame indices as matching each other:

$$
{}^0T_1\,{}^1T_2\,{}^2T_3
=
{}^0T_3
$$

This is not literal algebraic cancellation, but it is a helpful way of keeping track of which coordinate frames are being connected.

### What Happens Mathematically When We Combine Two Transformations?

Suppose we have two homogeneous transformation matrices:

$$
T_1=
\begin{bmatrix}
R_1&\mathbf{t}_1\\
\mathbf{0}^T&1
\end{bmatrix}
$$

and

$$
T_2=
\begin{bmatrix}
R_2&\mathbf{t}_2\\
\mathbf{0}^T&1
\end{bmatrix}
$$

Multiplying them together gives us:

$$
\boxed{
T_1T_2=
\begin{bmatrix}
R_1R_2&R_1\mathbf{t}_2+\mathbf{t}_1\\
\mathbf{0}^T&1
\end{bmatrix}
}
$$

There are two interesting things happening here.

First, the resulting rotation is obtained by multiplying the individual rotation matrices:

$$
R=R_1R_2
$$

Second, the resulting translation is not simply the sum of the two translation vectors:

$$
\mathbf{t}=R_1\mathbf{t}_2+\mathbf{t}_1
$$

The second translation must first be rotated into the coordinate directions of the first frame before it can be added to the first translation.

This is exactly what we encountered earlier with the two-link robot. The displacement of the second link depends not only on its own joint angle, but also on the orientation of the first link.

We are no longer trying to calculate the geometry of the entire robot at once. Instead, we describe how each coordinate frame relates to the next and let matrix multiplication take care of the rest.

### Why the Order Matters

One thing to be careful about is that matrix multiplication is generally not commutative.

$$
AB\neq BA
$$

Imagine we have a point located at $(1,0)$.

First, let's rotate it by 90 degrees around the origin and then translate it two units to the right.

After rotation:

$$
(1,0)\rightarrow(0,1)
$$

After translation:

$$
(0,1)\rightarrow(2,1)
$$

Now let's perform the same operations in the opposite order.

After translation:

$$
(1,0)\rightarrow(3,0)
$$

After rotation:

$$
(3,0)\rightarrow(0,3)
$$

We have applied exactly the same rotation and translation, yet we obtained two completely different results.

This is why the order of transformation matrices matters. When applying a matrix product to a column vector, the rightmost transformation acts first.

<section class="robot-activity shapes-activity math-activity" id="math-order" aria-labelledby="math-order-title">
  <h3 id="math-order-title">Does Order Matter?</h3>
  <p class="activity-hint">Start at the open circle (1, 0). Follow the green rotation arc and the brass translation to the solid endpoint on each grid.</p>
  <div data-kinematics-math="order"></div>
  <noscript>A 90° rotation followed by a 2-unit translation gives (2, 1). Reversing the order gives (0, 3).</noscript>
</section>

## Deriving Forward Kinematics Using Matrices

Let's use everything we have learned to derive the forward kinematics of our two-link robot again, this time using transformation matrices.

Recall that our first link rotates by $\theta_1$ and has length $L_1$.

To construct its local coordinate frame, we rotate around the base joint and then displace the frame origin along the rotated local x-axis.

Mathematically, we can construct this transformation as:

$$
{}^0T_1=
\operatorname{Rot}(\theta_1)
\operatorname{Trans}_x(L_1)
$$

where the homogeneous rotation matrix is:

$$
\operatorname{Rot}(\theta)=
\begin{bmatrix}
\cos\theta & -\sin\theta & 0\\
\sin\theta & \cos\theta & 0\\
0 & 0 & 1
\end{bmatrix}
$$

and the homogeneous translation matrix is:

$$
\operatorname{Trans}_x(L)=
\begin{bmatrix}
1&0&L\\
0&1&0\\
0&0&1
\end{bmatrix}
$$

Notice that when we apply this matrix product to a point, the translation acts first, followed by rotation. This is consistent with placing the new frame origin along the rotated link.

Multiplying these matrices gives us:

$$
{}^0T_1=
\begin{bmatrix}
\cos\theta_1 & -\sin\theta_1 & L_1\cos\theta_1\\
\sin\theta_1 & \cos\theta_1 & L_1\sin\theta_1\\
0 & 0 & 1
\end{bmatrix}
$$

Similarly, for the second link:

$$
{}^1T_2=
\begin{bmatrix}
\cos\theta_2 & -\sin\theta_2 & L_2\cos\theta_2\\
\sin\theta_2 & \cos\theta_2 & L_2\sin\theta_2\\
0 & 0 & 1
\end{bmatrix}
$$

To make the multiplication easier to read, let's introduce some shorthand notation:

$$
c_i=\cos\theta_i,\qquad
s_i=\sin\theta_i
$$

The complete transformation becomes:

$$
{}^0T_2=
\begin{bmatrix}
c_1 & -s_1 & L_1c_1\\
s_1 & c_1 & L_1s_1\\
0 & 0 & 1
\end{bmatrix}
\begin{bmatrix}
c_2 & -s_2 & L_2c_2\\
s_2 & c_2 & L_2s_2\\
0 & 0 & 1
\end{bmatrix}
$$

Let's focus on the translation component of the resulting matrix.

Multiplying the first row of the first matrix by the last column of the second matrix gives us:

$$
x=L_2c_1c_2-L_2s_1s_2+L_1c_1
$$

Rearranging:

$$
x=L_1c_1+L_2(c_1c_2-s_1s_2)
$$

Using the trigonometric identity:

$$
\cos(a+b)=\cos a\cos b-\sin a\sin b
$$

we obtain:

$$
x=L_1\cos\theta_1+
L_2\cos(\theta_1+\theta_2)
$$

We can perform the same operation for the y-coordinate:

$$
y=L_2s_1c_2+L_2c_1s_2+L_1s_1
$$

Rearranging:

$$
y=L_1s_1+L_2(s_1c_2+c_1s_2)
$$

Using the sine addition identity:

$$
\sin(a+b)=\sin a\cos b+\cos a\sin b
$$

we obtain:

$$
y=L_1\sin\theta_1+
L_2\sin(\theta_1+\theta_2)
$$

Finally, defining:

$$
c_{12}=\cos(\theta_1+\theta_2)
$$

$$
s_{12}=\sin(\theta_1+\theta_2)
$$

our complete transformation matrix becomes:

$$
\boxed{
{}^0T_2=
\begin{bmatrix}
c_{12}&-s_{12}&L_1c_1+L_2c_{12}\\
s_{12}&c_{12}&L_1s_1+L_2s_{12}\\
0&0&1
\end{bmatrix}
}
$$

Does the translation component look familiar?

It is exactly the same result we obtained using trigonometry earlier in this post.

The difference is that we have now derived it using a systematic method that can be extended to more complicated robots. We also obtain the orientation and position together in a single mathematical object.

### Verifying Our Previous Example

Let's revisit our earlier example:

$$
L_1=2,\quad L_2=1
$$

$$
\theta_1=30^\circ,\quad\theta_2=60^\circ
$$

Our individual transformation matrices become:

$$
{}^0T_1=
\begin{bmatrix}
\frac{\sqrt{3}}{2}&-\frac{1}{2}&\sqrt{3}\\
\frac{1}{2}&\frac{\sqrt{3}}{2}&1\\
0&0&1
\end{bmatrix}
$$

$$
{}^1T_2=
\begin{bmatrix}
\frac{1}{2}&-\frac{\sqrt{3}}{2}&\frac{1}{2}\\
\frac{\sqrt{3}}{2}&\frac{1}{2}&\frac{\sqrt{3}}{2}\\
0&0&1
\end{bmatrix}
$$

Multiplying them together:

$$
\boxed{
{}^0T_2=
\begin{bmatrix}
0&-1&\sqrt{3}\\
1&0&2\\
0&0&1
\end{bmatrix}
}
$$

The translation component gives us:

$$
\mathbf{p}_{ee}=
\begin{bmatrix}
\sqrt{3}\\
2
\end{bmatrix}
$$

And the rotation component:

$$
R=
\begin{bmatrix}
0&-1\\
1&0
\end{bmatrix}
$$

corresponds to a rotation of 90 degrees.

Once again, our final pose is:

$$
(x,y,\phi)\approx(1.732,2,90^\circ)
$$

Two different mathematical approaches, but the same result.

<section class="robot-activity shapes-activity math-activity" id="math-product" aria-labelledby="math-product-title">
  <h3 id="math-product-title">Matrix-Based Forward Kinematics Playground</h3>
  <p class="activity-hint">Change the arm, then select an entry in AB. Follow the outlined row of A and column of B to see how that entry is calculated.</p>
  <div data-kinematics-math="product"></div>
  <noscript>For the worked example, the last column of the product is (1.732, 2, 1), giving the same position as trigonometry.</noscript>
</section>

## What About Prismatic Joints?

So far, we have been working primarily with revolute joints. But one of the advantages of using homogeneous transformation matrices is that we can describe prismatic joints using the same mathematical framework.

Recall that a revolute joint introduces rotational movement, while a prismatic joint introduces linear movement.

Suppose we have a prismatic joint that moves along its local x-axis by a displacement $d$.

Its joint motion can be represented as:

$$
T(d)=
\begin{bmatrix}
1&0&d\\
0&1&0\\
0&0&1
\end{bmatrix}
$$

Notice that the rotation component is simply the identity matrix. The joint changes the position of the attached link without changing its orientation relative to the parent frame.

Now imagine a planar robot consisting of one revolute joint followed by one prismatic joint. This is commonly referred to as an RP robot.

For a simplified model where the prismatic joint extends directly along the rotated x-axis, we can represent its forward kinematics as:

$$
T(\theta,d)=
\operatorname{Rot}(\theta)
\operatorname{Trans}_x(d)
$$

Multiplying the matrices:

$$
T(\theta,d)=
\begin{bmatrix}
\cos\theta&-\sin\theta&d\cos\theta\\
\sin\theta&\cos\theta&d\sin\theta\\
0&0&1
\end{bmatrix}
$$

The resulting position is:

$$
x=d\cos\theta
$$

$$
y=d\sin\theta
$$

And the orientation remains:

$$
\phi=\theta
$$

If the robot also has a fixed initial link length $L$, we can simply replace $d$ with $L+d$ in this particular model.

This is quite useful because we don't need to develop an entirely different mathematical framework whenever we encounter a different joint type. We simply change the corresponding transformation matrix while keeping the overall method exactly the same.

<section class="robot-activity shapes-activity math-activity" id="math-joints" aria-labelledby="math-joints-title">
  <h3 id="math-joints-title">Revolute vs. Prismatic Joints</h3>
  <p class="activity-hint">Turn the shared shoulder. Then bend the elbow of the 2R arm or extend the sliding joint of the RP arm. Compare their second joint matrices.</p>
  <div data-kinematics-math="joints"></div>
  <noscript>Bending the elbow rotates the tool frame. Extending the sliding joint changes its position along the local x-axis.</noscript>
</section>

## Extending Forward Kinematics into Three Dimensions

So far, we have been working with planar robots because they are relatively easy to visualise. However, most of the ideas we have introduced extend naturally into three-dimensional space.

In two dimensions, there is only one independent axis of rotation, perpendicular to the plane.

In three dimensions, we can rotate around the x, y and z axes.

Using right-handed coordinate systems and the usual right-hand rule for positive rotations, the elementary rotation matrices are as follows.

### Rotation Around the x-Axis

$$
R_x(\theta)=
\begin{bmatrix}
1&0&0\\
0&\cos\theta&-\sin\theta\\
0&\sin\theta&\cos\theta
\end{bmatrix}
$$

Notice that the x-coordinate remains unchanged. Only the y and z coordinates are affected by the rotation.

### Rotation Around the y-Axis

$$
R_y(\theta)=
\begin{bmatrix}
\cos\theta&0&\sin\theta\\
0&1&0\\
-\sin\theta&0&\cos\theta
\end{bmatrix}
$$

Similarly, rotation around the y-axis leaves the y-coordinate unchanged.

### Rotation Around the z-Axis

$$
R_z(\theta)=
\begin{bmatrix}
\cos\theta&-\sin\theta&0\\
\sin\theta&\cos\theta&0\\
0&0&1
\end{bmatrix}
$$

This one should look particularly familiar. Its upper-left $2\times2$ block is exactly the two-dimensional rotation matrix we derived earlier.

In fact, a planar robot operating in the xy-plane can be thought of as a special case of a three-dimensional robot whose revolute joints rotate only around parallel z-axes.

These rotation matrices belong to the group $SO(3)$, which represents all proper rotations in three-dimensional space.

$$
SO(3)=
\left\{
R\in\mathbb{R}^{3\times3}
\mid R^TR=I,\ \det(R)=1
\right\}
$$

Although a three-dimensional rotation matrix contains nine elements, these elements cannot be chosen independently. The orthogonality constraints leave three independent degrees of freedom, while the determinant condition excludes reflections.

### Why Three-Dimensional Rotations Are More Complicated

An interesting difference between two-dimensional and three-dimensional rotations is that rotations around different axes generally do not commute.

For example:

$$
R_x(\alpha)R_y(\beta)
\neq
R_y(\beta)R_x(\alpha)
$$

You can actually demonstrate this yourself using a book. Hold it in front of you, rotate it 90 degrees around one fixed spatial axis, and then 90 degrees around a different fixed spatial axis. Return to the starting orientation and repeat the rotations in the opposite order.

You should notice that the final orientation is different.

This is one of the reasons why describing orientation in three-dimensional space becomes considerably more complicated than describing position.

<section class="robot-activity shapes-activity math-activity" id="math-spatial" aria-labelledby="math-spatial-title">
  <h3 id="math-spatial-title">3D Rotation Explorer</h3>
  <p class="activity-hint">Choose the order of the fixed-axis rotations for each cube. Compare the solid local axes with the dashed world axes and read the matrices below.</p>
  <div data-kinematics-math="spatial"></div>
  <noscript>Starting with the local z-axis pointing up, 90° about fixed x then y sends it along −y. Reversing those turns sends it along +x.</noscript>
</section>

### The Three-Dimensional Transformation Matrix

Just as we did in two dimensions, we can combine a rotation matrix and a translation vector into a homogeneous transformation matrix.

The difference is that our rotation matrix now has dimensions $3\times3$, and our translation vector has three components.

$$
T=
\begin{bmatrix}
r_{11}&r_{12}&r_{13}&p_x\\
r_{21}&r_{22}&r_{23}&p_y\\
r_{31}&r_{32}&r_{33}&p_z\\
0&0&0&1
\end{bmatrix}
$$

Or, more compactly:

$$
\boxed{
T=
\begin{bmatrix}
R&\mathbf{p}\\
\mathbf{0}^{T}&1
\end{bmatrix}
}
$$

There are two particularly important components in this matrix.

The upper-left $3\times3$ block represents the orientation:

$$
R=
\begin{bmatrix}
r_{11}&r_{12}&r_{13}\\
r_{21}&r_{22}&r_{23}\\
r_{31}&r_{32}&r_{33}
\end{bmatrix}
$$

Each column describes one of the local coordinate axes expressed in the reference frame.

The upper three elements of the last column represent the position:

$$
\mathbf{p}=
\begin{bmatrix}
p_x\\p_y\\p_z
\end{bmatrix}
$$

Together, they completely describe a rigid-body pose in three-dimensional space.

These matrices belong to $SE(3)$, known as the Special Euclidean Group in three dimensions.

$$
SE(3)=
\left\{
\begin{bmatrix}
R&\mathbf{p}\\
\mathbf{0}^T&1
\end{bmatrix}
\ \middle|
R\in SO(3),
\mathbf{p}\in\mathbb{R}^3
\right\}
$$

Remember the notation we introduced at the beginning of this post?

$$
f:\mathcal{Q}\rightarrow SE(3)
$$

We can now understand what this actually means. Forward kinematics takes a robot's configuration and maps it to a rigid-body transformation describing the end-effector's position and orientation in three-dimensional space.

A general rigid-body pose in three-dimensional space has six degrees of freedom: three for position and three for orientation. However, this does not mean that every robot can reach every possible pose. The robot's geometry, number of independent joints and joint limits determine which poses are actually reachable.

## Putting Everything Together

For a general serial robot with n joints, we can assign coordinate frames along its kinematic chain and construct a transformation matrix between each neighbouring pair.

Each joint transformation depends on the corresponding joint variable and the fixed geometry of the robot.

For a revolute joint, this variable is an angle. For a prismatic joint, it is a displacement.

The complete forward kinematics equation can be written as:

$$
\boxed{
{}^0T_n(\mathbf{q})
=
\prod_{i=1}^{n}
{}^{i-1}T_i(q_i)
}
$$

where the product is taken in increasing order of the joint indices.

Expanding the product:

$$
{}^0T_n=
{}^0T_1
{}^1T_2
{}^2T_3
\cdots
{}^{n-1}T_n
$$

If the end-effector has an additional fixed offset, such as the length of a gripper attached to the final link, we can include one more transformation:

$$
{}^0T_{ee}
=
{}^0T_n{}^nT_{ee}
$$

This final matrix contains the information we were looking for all along.

The beauty of this approach is that the underlying operation remains the same regardless of how many joints the robot has.

For a two-joint robot, we compose two joint transformations. For a six-joint robot, we compose six. The complexity of the geometry is contained within the individual matrices rather than in the overall method.

There is also another useful consequence. We don't necessarily have to calculate the pose of the final end-effector only. If we stop the multiplication at the third joint, for example, we obtain the pose of the third coordinate frame:

$$
{}^0T_3=
{}^0T_1{}^1T_2{}^2T_3
$$

This means that we can calculate the position and orientation of every part of the robot, not just its hand.

This is particularly important for tasks such as robot visualisation, collision detection and motion planning.

Of course, we still need to determine those individual transformation matrices correctly. There are several systematic approaches for doing this, including the **Denavit–Hartenberg convention** and the **Product of Exponentials formulation**.

But those are topics for another post.

<section class="robot-activity shapes-activity math-activity" id="math-builder" aria-labelledby="math-builder-title">
  <h3 id="math-builder-title">Build Your Own Robot</h3>
  <p class="activity-hint">Add a joint, choose its type and adjust its geometry. Select any joint to inspect its local matrix and the product from the base to that frame.</p>
  <div data-kinematics-math="builder"></div>
  <noscript>Starting with the example’s two joints, adding a straight link of length 1 moves the tool from (1.732, 2) to (1.732, 3).</noscript>
</section>

## Implementing Forward Kinematics in Python

Now that we have derived the mathematics, let's see what the implementation actually looks like.

We will start with our planar robot and use NumPy to perform the matrix multiplication.

### Constructing an Individual Link Transformation

```python
import numpy as np


def link_transform(theta, length):
    """
    Construct the homogeneous transformation
    matrix for a planar revolute joint followed
    by a rigid link.

    Parameters
    ----------
    theta : float
        Joint angle in radians.
    length : float
        Length of the link.

    Returns
    -------
    np.ndarray
        A 3 x 3 homogeneous transformation matrix.
    """

    c = np.cos(theta)
    s = np.sin(theta)

    return np.array([
        [c, -s, length * c],
        [s,  c, length * s],
        [0,  0,          1]
    ])
```

This function is simply a direct translation of the mathematical expression we derived earlier:

$$
T_i=
\begin{bmatrix}
\cos\theta_i&-\sin\theta_i&L_i\cos\theta_i\\
\sin\theta_i&\cos\theta_i&L_i\sin\theta_i\\
0&0&1
\end{bmatrix}
$$

### Computing the Complete Forward Kinematics

```python
def forward_kinematics(joint_angles, link_lengths):
    """
    Compute the forward kinematics of a planar
    robot with an arbitrary number of revolute joints.
    """

    if len(joint_angles) != len(link_lengths):
        raise ValueError(
            "Each joint must have a corresponding link length."
        )

    T = np.eye(3)

    for theta, length in zip(
        joint_angles, link_lengths
    ):
        T = T @ link_transform(theta, length)

    return T
```

Notice that we are not explicitly calculating the cumulative joint angles or writing separate trigonometric equations for every link.

We simply start with the identity matrix:

$$
I=
\begin{bmatrix}
1&0&0\\
0&1&0\\
0&0&1
\end{bmatrix}
$$

which represents no rotation or translation, and multiply each link transformation in sequence.

### Testing Our Implementation

Let's test it using our earlier example:

```python
joint_angles = np.deg2rad([30, 60])
link_lengths = [2, 1]

T = forward_kinematics(
    joint_angles,
    link_lengths
)

print("Transformation matrix:")
print(np.round(T, 4))
```

The expected output is:

```text
Transformation matrix:
[[ 0.     -1.      1.7321]
 [ 1.      0.      2.    ]
 [ 0.      0.      1.    ]]
```

To extract the end-effector position, we simply take the first two elements of the last column:

```python
position = T[:2, 2]

print("Position:", position)
```

```text
Position: [1.73205081 2.        ]
```

To extract the planar orientation, we can use the `atan2` function:

```python
orientation = np.arctan2(
    T[1, 0],
    T[0, 0]
)

print(
    "Orientation:",
    np.rad2deg(orientation)
)
```

```text
Orientation: 90.0
```

Why `atan2`?

From our rotation matrix, we know that:

$$
R_{21}=\sin\phi
$$

and

$$
R_{11}=\cos\phi
$$

Therefore:

$$
\phi=\operatorname{atan2}(R_{21},R_{11})
$$

Unlike using ordinary inverse tangent alone, `atan2` uses the signs of both components to determine the correct quadrant of the angle.

The result matches our original trigonometric calculation.

### Scaling to More Joints

What is particularly nice about this implementation is that it already supports an arbitrary number of planar revolute joints under the same link-frame assumptions.

We can introduce a third joint by simply changing the input:

```python
joint_angles = np.deg2rad([30, 60, -45])
link_lengths = [2, 1, 0.5]

T = forward_kinematics(
    joint_angles,
    link_lengths
)

print(np.round(T, 4))
```

The forward kinematics function itself remains unchanged.

To extend this implementation to three-dimensional robots, we would use $4\times4$ transformation matrices and construct each transformation according to the geometry and joint type of the actual robot.

The core algorithm, however, would still be exactly the same.

## A Few Things Worth Thinking About

We have been assuming throughout this post that we know the exact joint configurations and physical dimensions of the robot.

For a simulated robot, these assumptions are usually straightforward. But for a physical robot, things are slightly more complicated.

What if the joint encoder has a small measurement error? What if the actual length of a link differs slightly from its specified length? What if there is mechanical backlash or the structure of the robot bends under a heavy load?

Forward kinematics describes the pose predicted by our kinematic model. If the model or its inputs are inaccurate, the predicted pose may differ from the actual pose.

This is why robot calibration and accurate state estimation are important in real-world robotic systems.

Another interesting question is what happens when we slightly change a joint angle.

For example, suppose we rotate the first joint by just one degree. How much does the end-effector move? Does rotating the second joint by one degree produce the same amount of movement?

Not necessarily. The relationship depends on the current configuration of the robot and the geometry of its links.

Mathematically, we can investigate this relationship by differentiating the forward kinematics function with respect to the joint variables.

Recall that the position of our two-link planar robot is:

$$
\mathbf{p}(\mathbf{q})=
\begin{bmatrix}
L_1\cos\theta_1+L_2\cos(\theta_1+\theta_2)\\
L_1\sin\theta_1+L_2\sin(\theta_1+\theta_2)
\end{bmatrix}
$$

If we calculate the partial derivative of each Cartesian coordinate with respect to each joint angle, we obtain:

$$
J(\mathbf{q})=
\frac{\partial\mathbf{p}(\mathbf{q})}
{\partial\mathbf{q}}
$$

Which can be written as:

$$
J(\mathbf{q})=
\begin{bmatrix}
\frac{\partial x}{\partial\theta_1}&
\frac{\partial x}{\partial\theta_2}\\
\frac{\partial y}{\partial\theta_1}&
\frac{\partial y}{\partial\theta_2}
\end{bmatrix}
$$

This gives us something called the **Jacobian matrix**.

It allows us to relate small changes in joint configuration to approximate changes in end-effector position:

$$
\Delta\mathbf{p}\approx
J(\mathbf{q})\Delta\mathbf{q}
$$

And, through the chain rule, it also allows us to relate joint velocities to end-effector velocities:

$$
\dot{\mathbf{p}}=
J(\mathbf{q})\dot{\mathbf{q}}
$$

We have now moved from asking where the robot's hand is to asking how its hand moves when the joints move.

And that opens up an entirely new area of robotics known as differential kinematics.

We won't go into the details of Jacobians just yet, but keep this connection in mind. Many of the mathematical concepts we will encounter later in robotics are built directly on top of the forward kinematics function we have just derived.

## Final Thoughts

At first glance, transformation matrices might seem unnecessarily complicated. Why introduce another coordinate? Why multiply all these matrices when we could just use trigonometry?

But once we understand what each matrix represents, the reasoning becomes much clearer.

Each link has its own coordinate frame. Each joint changes the relationship between neighbouring frames. By composing those relationships, we can describe the pose of the entire kinematic chain.

What I find particularly elegant about this approach is that we can break a complicated geometric problem into a sequence of much smaller, more manageable problems. We don't need to understand the geometry of the entire robot all at once. We only need to understand how each part relates to the next.

And although we started with something as simple as a right-angled triangle, we ended up with a mathematical framework capable of describing sophisticated three-dimensional robotic systems.

There is still one practical question we haven't fully addressed, though. If someone gives us an actual six-joint industrial robot, how do we systematically determine the individual transformation matrices from its physical structure?

We could derive them manually, but it would be nice if there were a standard convention for doing this.

This is where the Denavit–Hartenberg convention comes in, which we will explore in the next post.

Eventually, we will also look at what happens when we try to solve the problem in the opposite direction. Instead of knowing the joint angles and calculating the end-effector pose, what if we know where we want the robot's hand to be but don't know which joint angles will get it there?

That is the inverse kinematics problem, and as we will discover, going backwards is not quite as straightforward as going forwards.

## Curious to Learn More?

If you want to explore the mathematics behind forward kinematics in more depth, here are some resources worth checking out. Whether you want to strengthen your mathematical foundations, develop a better geometric intuition, or get your hands dirty with some code, there is a little bit of everything here.

### Mathematical Foundations

- [Essence of Linear Algebra — 3Blue1Brown](https://www.3blue1brown.com/topics/linear-algebra) — A fantastic visual introduction to vectors, basis vectors, linear transformations and matrix multiplication. I would particularly recommend the lessons on linear transformations and matrix multiplication if you want to develop a better geometric understanding of rotation matrices.

- [MIT 18.06 — Linear Algebra](https://ocw.mit.edu/courses/18-06-linear-algebra-spring-2010/) — A more rigorous treatment of linear algebra by Professor Gilbert Strang, particularly useful for understanding orthogonality, determinants, basis vectors and matrix operations.

### Robotics Theory

- [Modern Robotics: Mechanics, Planning, and Control — Kevin M. Lynch and Frank C. Park](https://modernrobotics.northwestern.edu/) — A comprehensive textbook on the mathematics of robotics. A free preprint is available through the official website. The following sections are particularly relevant to this post:

  - Chapter 2 — Configuration Space
  - Section 3.2.1 — Rotation Matrices
  - Section 3.3.1 — Homogeneous Transformation Matrices
  - Chapter 4 — Forward Kinematics
  - Appendix C — Denavit–Hartenberg Parameters

- [Modern Robotics — Video Lectures](https://modernrobotics.northwestern.edu/nu-gm-book-resource/) — Short lectures that complement the textbook and provide visual explanations of rotation matrices, coordinate frames, rigid-body transformations and forward kinematics.

- [Robotics, Vision and Control — Peter Corke](https://petercorke.com/rvc/) — A practical resource that bridges mathematical theory and computational implementations in robotics.

### Learning by Doing

Once you are comfortable with the mathematics, I would encourage you to implement forward kinematics from scratch before exploring existing robotics libraries. It is much easier to understand what a library is doing when you have already worked through the underlying calculations yourself.

- [Robotics Toolbox for Python](https://github.com/petercorke/robotics-toolbox-python) — An open-source library for experimenting with robot modelling, forward and inverse kinematics, dynamics and motion planning. You can use it to compare your own implementations against established robot models.

- [Spatial Math Toolbox for Python](https://github.com/bdaiinstitute/spatialmath-python) — Particularly useful for experimenting with rotation matrices, homogeneous transformations, $SO(3)$ and $SE(3)$.

- [Modern Robotics Code Library](https://github.com/NxRLab/ModernRobotics) — Companion implementations of the mathematical concepts introduced in the Modern Robotics textbook.

### A Little Challenge

If you want to put what we have learned into practice, here are a few things you could try:

1. Derive the forward kinematics of a three-link planar robot using only trigonometry.
2. Derive the same equations using homogeneous transformation matrices and verify that both approaches produce identical results.
3. Extend our Python implementation to support both revolute and prismatic joints.
4. Implement three-dimensional rotation matrices from scratch and investigate how changing the order of multiplication affects the final orientation.
5. Implement forward kinematics for a simple three-dimensional robot arm and calculate the pose of each individual link relative to the base frame.
6. Compare your implementation against the Robotics Toolbox for Python using randomly generated joint configurations.

And here is something interesting to think about: what if we sampled thousands of different joint configurations and plotted every possible end-effector position?

What kind of shape would emerge? How would that shape change if we restricted the movement of certain joints? What happens if the first link is significantly longer than the second?

This is actually a nice introduction to another important concept in robotics — the robot's reachable workspace.

But we will leave that for another day.
